import OpenAI from "openai";
import { z } from "zod";
import { type QuestionCategory, type QuestionDifficulty } from "@shared/schema";

// Zod schema for AI scoring response validation
const aiScoringResponseSchema = z.object({
  score: z.number().min(0),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  suggestions: z.array(z.string()).default([]),
  confidenceScore: z.number().min(0).max(1).default(0.5),
  detailedFeedback: z.string().default("No detailed feedback provided"),
  wordCount: z.number().min(0).default(0),
  codeBlocks: z.number().min(0).default(0),
  keywordsFound: z.array(z.string()).default([]),
  completeness: z.number().min(0).max(1).default(0.5),
  clarity: z.number().min(0).max(1).default(0.5)
});

// PII patterns to redact from prompts
const PII_PATTERNS = [
  /\b\d{3}-\d{2}-\d{4}\b/g, // SSN
  /\b\d{3}-\d{3}-\d{4}\b/g, // Phone numbers
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, // Email addresses
  /\b\d{4}\s?\d{4}\s?\d{4}\s?\d{4}\b/g, // Credit card numbers
  /\b\d{1,5}\s+[A-Za-z\s]+(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Boulevard|Blvd|Place|Pl)\b/gi, // Addresses
];

interface AIServiceConfig {
  model: string;
  temperature: number;
  maxTokens: number;
  timeout: number;
  maxRetries: number;
  retryDelay: number;
}

interface ScoringResult {
  score: number;
  aiEvaluation: {
    strengths: string[];
    weaknesses: string[];
    suggestions: string[];
    confidenceScore: number;
    detailedFeedback: string;
  };
  answerMetadata: {
    wordCount: number;
    codeBlocks: number;
    keywordsFound: string[];
    completeness: number;
    clarity: number;
  };
}

export class AIService {
  private openai: OpenAI | null = null;
  private config: AIServiceConfig;
  private logger: Console;

  constructor(config?: Partial<AIServiceConfig>) {
    this.config = {
      model: "gpt-4", // Use stable model instead of gpt-5
      temperature: 0.1, // Low temperature for consistent, factual responses
      maxTokens: 1500,
      timeout: 30000, // 30 seconds timeout
      maxRetries: 3,
      retryDelay: 1000,
      ...config
    };
    
    this.logger = console;
    this.initializeOpenAI();
  }

  private initializeOpenAI(): void {
    try {
      if (process.env.OPENAI_API_KEY) {
        this.openai = new OpenAI({ 
          apiKey: process.env.OPENAI_API_KEY,
          timeout: this.config.timeout
        });
        this.logger.info('AI Service initialized with OpenAI');
      } else {
        this.logger.warn('OPENAI_API_KEY not found. AI scoring will use fallback implementation.');
      }
    } catch (error) {
      this.logger.warn('Failed to initialize OpenAI client. AI scoring will use fallback implementation.', error);
    }
  }

  /**
   * Redacts PII from input text to protect privacy
   */
  private redactPII(text: string): string {
    let redactedText = text;
    
    PII_PATTERNS.forEach(pattern => {
      redactedText = redactedText.replace(pattern, '[REDACTED]');
    });
    
    return redactedText;
  }

  /**
   * Retry mechanism for API calls
   */
  private async retryWithBackoff<T>(
    operation: () => Promise<T>,
    retries: number = this.config.maxRetries
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (retries > 0) {
        this.logger.warn(`Operation failed, retrying in ${this.config.retryDelay}ms. Retries left: ${retries}`);
        await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
        return this.retryWithBackoff(operation, retries - 1);
      }
      throw error;
    }
  }

  /**
   * Validates and sanitizes AI response using Zod schema
   */
  private validateAIResponse(response: any, maxScore: number): ScoringResult {
    try {
      const validated = aiScoringResponseSchema.parse(response);
      
      return {
        score: Math.min(Math.max(0, validated.score), maxScore),
        aiEvaluation: {
          strengths: validated.strengths,
          weaknesses: validated.weaknesses,
          suggestions: validated.suggestions,
          confidenceScore: validated.confidenceScore,
          detailedFeedback: validated.detailedFeedback
        },
        answerMetadata: {
          wordCount: validated.wordCount,
          codeBlocks: validated.codeBlocks,
          keywordsFound: validated.keywordsFound,
          completeness: validated.completeness,
          clarity: validated.clarity
        }
      };
    } catch (error) {
      this.logger.error('AI response validation failed:', error);
      throw new Error('Invalid AI response format');
    }
  }

  /**
   * Score an interview answer using AI with privacy protection and robust error handling
   */
  async scoreAnswer(
    question: string, 
    answer: string, 
    maxScore: number, 
    category: QuestionCategory, 
    difficulty: QuestionDifficulty, 
    evaluationCriteria?: any,
    allowPII: boolean = false
  ): Promise<ScoringResult> {
    // Check if OpenAI is available
    if (!this.openai) {
      this.logger.info('OpenAI not available, using fallback scoring');
      return this.getFallbackScoring(answer, maxScore, question, category, difficulty);
    }

    try {
      // Redact PII from inputs unless explicitly allowed
      const processedQuestion = allowPII ? question : this.redactPII(question);
      const processedAnswer = allowPII ? answer : this.redactPII(answer);

      const prompt = `
Evaluate this technical interview answer with strict adherence to the JSON format specified below.

Question: ${processedQuestion}
Category: ${category}
Difficulty: ${difficulty}
Answer: ${processedAnswer}
Max Score: ${maxScore}

${evaluationCriteria ? `Evaluation Criteria: ${JSON.stringify(evaluationCriteria)}` : ''}

IMPORTANT: Respond ONLY with valid JSON in exactly this format:
{
  "score": number (0-${maxScore}),
  "strengths": ["string", "string"],
  "weaknesses": ["string", "string"],
  "suggestions": ["string", "string"],
  "confidenceScore": number (0-1),
  "detailedFeedback": "string",
  "wordCount": number,
  "codeBlocks": number,
  "keywordsFound": ["string", "string"],
  "completeness": number (0-1),
  "clarity": number (0-1)
}

Focus on technical accuracy, completeness, and clarity in your evaluation.`;

      const scoringOperation = async () => {
        const response = await this.openai!.chat.completions.create({
          model: this.config.model,
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
          temperature: this.config.temperature,
          max_tokens: this.config.maxTokens
        });

        const content = response.choices[0].message.content;
        if (!content) {
          throw new Error('Empty response from AI service');
        }

        const evaluation = JSON.parse(content);
        return this.validateAIResponse(evaluation, maxScore);
      };

      return await this.retryWithBackoff(scoringOperation);

    } catch (error) {
      this.logger.error('AI scoring error:', error);
      
      // Fallback to basic scoring on any error
      return this.getFallbackScoring(answer, maxScore, question, category, difficulty);
    }
  }

  /**
   * Generate chat response with privacy protection
   */
  async generateChatResponse(
    message: string, 
    sessionContext: any,
    allowPII: boolean = false
  ): Promise<string> {
    // Check if OpenAI is available
    if (!this.openai) {
      return this.getFallbackChatResponse(message, sessionContext);
    }

    try {
      // Redact PII from message unless explicitly allowed
      const processedMessage = allowPII ? message : this.redactPII(message);

      const prompt = `
You are an AI interview assistant. The candidate has sent: "${processedMessage}"

Session context: ${JSON.stringify(sessionContext)}

Provide a helpful, encouraging response that:
1. Addresses their question or concern
2. Provides guidance without giving away answers
3. Keeps the interview on track
4. Maintains a professional yet friendly tone

Keep the response concise (2-3 sentences).`;

      const chatOperation = async () => {
        const response = await this.openai!.chat.completions.create({
          model: this.config.model,
          messages: [{ role: "user", content: prompt }],
          temperature: this.config.temperature,
          max_tokens: 200 // Shorter responses for chat
        });

        return response.choices[0].message.content || "I'm here to help! Could you please clarify your question?";
      };

      return await this.retryWithBackoff(chatOperation);

    } catch (error) {
      this.logger.error('Chat response generation error:', error);
      return this.getFallbackChatResponse(message, sessionContext);
    }
  }

  /**
   * Fallback scoring algorithm when AI is not available
   */
  private getFallbackScoring(
    answer: string, 
    maxScore: number, 
    question: string, 
    category: QuestionCategory, 
    difficulty: QuestionDifficulty
  ): ScoringResult {
    const wordCount = answer.split(' ').length;
    const codeBlocks = (answer.match(/```[\s\S]*?```/g) || []).length;
    
    // Basic scoring algorithm
    let score = 0;
    
    // Base score on word count
    if (wordCount > 100) score += maxScore * 0.4;
    else if (wordCount > 50) score += maxScore * 0.3;
    else if (wordCount > 20) score += maxScore * 0.2;
    else if (wordCount > 5) score += maxScore * 0.1;
    
    // Bonus for code examples
    if (codeBlocks > 0) score += maxScore * 0.2;
    
    // Bonus for technical keywords
    const technicalKeywords = [
      'function', 'variable', 'const', 'let', 'var', 'array', 'object', 'string', 'number', 'boolean',
      'if', 'else', 'for', 'while', 'loop', 'return', 'class', 'method', 'property', 'async', 'await',
      'promise', 'callback', 'api', 'http', 'json', 'algorithm', 'complexity', 'performance'
    ];
    
    const foundKeywords = technicalKeywords.filter(keyword => 
      answer.toLowerCase().includes(keyword)
    );
    
    if (foundKeywords.length > 3) score += maxScore * 0.2;
    else if (foundKeywords.length > 1) score += maxScore * 0.1;
    
    // Difficulty adjustment
    if (difficulty === 'easy') score = Math.min(score * 1.1, maxScore);
    else if (difficulty === 'hard') score = score * 0.9;
    
    const finalScore = Math.min(Math.max(0, Math.round(score)), maxScore);
    
    return {
      score: finalScore,
      aiEvaluation: {
        strengths: this.generateBasicStrengths(answer, wordCount, codeBlocks, foundKeywords),
        weaknesses: this.generateBasicWeaknesses(answer, wordCount, codeBlocks),
        suggestions: this.generateBasicSuggestions(category, difficulty),
        confidenceScore: 0.5,
        detailedFeedback: "Basic algorithmic scoring applied. Answer evaluated based on length, technical content, and code examples."
      },
      answerMetadata: {
        wordCount,
        codeBlocks,
        keywordsFound: foundKeywords,
        completeness: wordCount > 50 ? 0.7 : wordCount > 20 ? 0.5 : 0.3,
        clarity: wordCount > 30 && foundKeywords.length > 1 ? 0.6 : 0.4
      }
    };
  }

  private generateBasicStrengths(answer: string, wordCount: number, codeBlocks: number, keywords: string[]): string[] {
    const strengths = [];
    if (wordCount > 50) strengths.push("Provided detailed explanation");
    if (codeBlocks > 0) strengths.push("Included code examples");
    if (keywords.length > 2) strengths.push("Used relevant technical terminology");
    if (answer.includes('?') || answer.includes('example')) strengths.push("Asked clarifying questions or provided examples");
    return strengths.length > 0 ? strengths : ["Answer provided"];
  }

  private generateBasicWeaknesses(answer: string, wordCount: number, codeBlocks: number): string[] {
    const weaknesses = [];
    if (wordCount < 20) weaknesses.push("Answer could be more detailed");
    if (codeBlocks === 0 && wordCount > 30) weaknesses.push("Could benefit from code examples");
    if (!answer.includes('.') && wordCount > 10) weaknesses.push("Consider structuring answer in sentences");
    return weaknesses.length > 0 ? weaknesses : ["Could provide more detail"];
  }

  private generateBasicSuggestions(category: QuestionCategory, difficulty: QuestionDifficulty): string[] {
    const suggestions = [
      "Provide specific examples to illustrate your points",
      "Consider explaining your thought process step by step"
    ];
    
    if (category === 'algorithms') {
      suggestions.push("Discuss time and space complexity");
    } else if (category === 'javascript') {
      suggestions.push("Include code snippets to demonstrate concepts");
    }
    
    if (difficulty === 'hard') {
      suggestions.push("Consider edge cases and alternative approaches");
    }
    
    return suggestions;
  }

  private getFallbackChatResponse(message: string, sessionContext: any): string {
    const lowerMessage = message.toLowerCase();
    
    // Handle common questions/requests
    if (lowerMessage.includes('help') || lowerMessage.includes('stuck')) {
      return "I understand you might need some guidance. Break down the problem into smaller parts and think about what you know about this topic. You're doing great!";
    }
    
    if (lowerMessage.includes('time') || lowerMessage.includes('how long')) {
      return "Take your time to think through the answer carefully. Focus on explaining your thought process clearly rather than rushing.";
    }
    
    if (lowerMessage.includes('clarify') || lowerMessage.includes('understand') || lowerMessage.includes('mean')) {
      return "Great question! Think about the key concepts involved and try to explain what you understand so far. I can't give away the answer, but your approach matters more than perfection.";
    }
    
    if (lowerMessage.includes('correct') || lowerMessage.includes('right')) {
      return "Focus on explaining your reasoning and thought process. There might be multiple valid approaches to consider.";
    }
    
    if (lowerMessage.includes('done') || lowerMessage.includes('finished') || lowerMessage.includes('complete')) {
      return "Great! If you're satisfied with your answer, you can submit it. Remember, you can always add more details if you think of anything else.";
    }
    
    if (lowerMessage.includes('thank') || lowerMessage.includes('thanks')) {
      return "You're welcome! Keep up the good work. Feel free to ask if you have any other questions about the process.";
    }
    
    // Default responses based on session context
    if (sessionContext?.status === 'completed') {
      return "Congratulations on completing the interview! Your responses have been recorded and will be reviewed.";
    }
    
    if (sessionContext?.currentQuestionIndex !== undefined) {
      const remaining = sessionContext.totalQuestions - sessionContext.currentQuestionIndex;
      if (remaining > 1) {
        return `I'm here to help! You have ${remaining} questions remaining. Take your time with each one and remember to explain your thinking.`;
      }
    }
    
    return "I'm here to assist you during the interview. Feel free to ask about the process, but remember I can't help with the actual answers. You're doing well!";
  }

  /**
   * Health check for the AI service
   */
  async healthCheck(): Promise<{ status: string; model: string; hasApiKey: boolean }> {
    return {
      status: this.openai ? 'available' : 'fallback',
      model: this.config.model,
      hasApiKey: !!process.env.OPENAI_API_KEY
    };
  }
}

// Export singleton instance
export const aiService = new AIService();