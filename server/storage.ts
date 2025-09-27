import { 
  type Candidate, type InsertCandidate,
  type InterviewSession, type InsertInterviewSession,
  type ChatMessage, type InsertChatMessage,
  type QuestionBankItem, type InsertQuestionBankItem,
  type InterviewAnswer, type InsertInterviewAnswer,
  type CandidateAnalytics, type InsertCandidateAnalytics,
  type SystemAnalytics, type InsertSystemAnalytics,
  type QuestionCategory, type QuestionDifficulty, type InterviewStatus
} from "@shared/schema";
import { randomUUID } from "crypto";

// Complete storage interface for AI Interview Assistant
export interface IStorage {
  // Candidate management
  getCandidate(id: string): Promise<Candidate | undefined>;
  getCandidateByEmail(email: string): Promise<Candidate | undefined>;
  createCandidate(candidate: InsertCandidate): Promise<Candidate>;
  updateCandidate(id: string, updates: Partial<InsertCandidate>): Promise<Candidate | undefined>;
  getAllCandidates(): Promise<Candidate[]>;
  getCandidatesByStatus(status: InterviewStatus): Promise<Candidate[]>;

  // Interview session management
  getInterviewSession(id: string): Promise<InterviewSession | undefined>;
  getSessionsByCandidate(candidateId: string): Promise<InterviewSession[]>;
  createInterviewSession(session: InsertInterviewSession): Promise<InterviewSession>;
  updateInterviewSession(id: string, updates: Partial<InsertInterviewSession>): Promise<InterviewSession | undefined>;
  getActiveSession(candidateId: string): Promise<InterviewSession | undefined>;

  // Chat message management
  getChatMessage(id: string): Promise<ChatMessage | undefined>;
  getMessagesByCandidate(candidateId: string): Promise<ChatMessage[]>;
  getMessagesBySession(sessionId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getLatestMessages(candidateId: string, limit: number): Promise<ChatMessage[]>;

  // Question bank management
  getQuestion(id: string): Promise<QuestionBankItem | undefined>;
  getAllQuestions(): Promise<QuestionBankItem[]>;
  getQuestionsByCategory(category: QuestionCategory): Promise<QuestionBankItem[]>;
  getQuestionsByDifficulty(difficulty: QuestionDifficulty): Promise<QuestionBankItem[]>;
  createQuestion(question: InsertQuestionBankItem): Promise<QuestionBankItem>;
  updateQuestion(id: string, updates: Partial<InsertQuestionBankItem>): Promise<QuestionBankItem | undefined>;
  getRandomQuestions(categories: QuestionCategory[], difficulties: QuestionDifficulty[], count: number): Promise<QuestionBankItem[]>;

  // Interview answer management
  getInterviewAnswer(id: string): Promise<InterviewAnswer | undefined>;
  getAnswersByCandidate(candidateId: string): Promise<InterviewAnswer[]>;
  getAnswersBySession(sessionId: string): Promise<InterviewAnswer[]>;
  createInterviewAnswer(answer: InsertInterviewAnswer): Promise<InterviewAnswer>;
  updateInterviewAnswer(id: string, updates: Partial<InsertInterviewAnswer>): Promise<InterviewAnswer | undefined>;

  // Analytics management
  getCandidateAnalytics(candidateId: string): Promise<CandidateAnalytics | undefined>;
  createCandidateAnalytics(analytics: InsertCandidateAnalytics): Promise<CandidateAnalytics>;
  updateCandidateAnalytics(id: string, updates: Partial<InsertCandidateAnalytics>): Promise<CandidateAnalytics | undefined>;
  getSystemAnalytics(dateRange: string, periodStart: Date, periodEnd: Date): Promise<SystemAnalytics | undefined>;
  createSystemAnalytics(analytics: InsertSystemAnalytics): Promise<SystemAnalytics>;

  // Complex queries for dashboard and analytics
  getCandidateWithFullData(candidateId: string): Promise<{
    candidate: Candidate;
    sessions: InterviewSession[];
    messages: ChatMessage[];
    answers: InterviewAnswer[];
    analytics?: CandidateAnalytics;
  } | undefined>;
  getLeaderboard(limit: number): Promise<{
    candidate: Candidate;
    analytics: CandidateAnalytics;
  }[]>;
  getPerformanceStats(): Promise<{
    totalCandidates: number;
    completedInterviews: number;
    averageScore: number;
    scoreDistribution: Record<string, number>;
  }>;
}

export class MemStorage implements IStorage {
  private candidates: Map<string, Candidate>;
  private interviewSessions: Map<string, InterviewSession>;
  private chatMessages: Map<string, ChatMessage>;
  private questionBank: Map<string, QuestionBankItem>;
  private interviewAnswers: Map<string, InterviewAnswer>;
  private candidateAnalytics: Map<string, CandidateAnalytics>;
  private systemAnalytics: Map<string, SystemAnalytics>;

  constructor() {
    this.candidates = new Map();
    this.interviewSessions = new Map();
    this.chatMessages = new Map();
    this.questionBank = new Map();
    this.interviewAnswers = new Map();
    this.candidateAnalytics = new Map();
    this.systemAnalytics = new Map();
    
    // Initialize with some sample questions
    this.initializeSampleQuestions();
  }

  private initializeSampleQuestions() {
    const sampleQuestions: InsertQuestionBankItem[] = [
      {
        text: "What is the difference between let and var in JavaScript?",
        category: "javascript",
        difficulty: "easy",
        timeLimit: 120,
        maxScore: 10,
        keywords: ["let", "var", "scope", "hoisting"],
        topics: ["variables", "scope"],
        evaluationCriteria: {
          keyPoints: ["Block scope vs function scope", "Hoisting behavior", "Temporal dead zone"],
          scoringRubric: {
            excellent: "Explains scope differences, hoisting, and temporal dead zone clearly",
            good: "Explains main differences with some detail",
            fair: "Basic understanding of differences",
            poor: "Incorrect or missing key concepts"
          }
        },
        isActive: true
      },
      {
        text: "Explain closures in JavaScript and provide an example.",
        category: "javascript",
        difficulty: "medium",
        timeLimit: 180,
        maxScore: 20,
        keywords: ["closure", "lexical scope", "function"],
        topics: ["functions", "scope", "closures"],
        evaluationCriteria: {
          keyPoints: ["Lexical scoping", "Function access to outer variables", "Practical example"],
          scoringRubric: {
            excellent: "Clear explanation with correct example and use cases",
            good: "Good explanation with example",
            fair: "Basic understanding, example may have issues",
            poor: "Incorrect explanation or no example"
          }
        },
        isActive: true
      },
      {
        text: "Implement a debounce function from scratch.",
        category: "algorithms",
        difficulty: "hard",
        timeLimit: 300,
        maxScore: 25,
        keywords: ["debounce", "setTimeout", "clearTimeout"],
        topics: ["algorithms", "timing", "optimization"],
        evaluationCriteria: {
          keyPoints: ["Correct implementation", "Handles timing properly", "Returns function"],
          scoringRubric: {
            excellent: "Complete, correct implementation with edge case handling",
            good: "Working implementation with minor issues",
            fair: "Basic implementation, some functionality missing",
            poor: "Incorrect or incomplete implementation"
          }
        },
        isActive: true
      }
    ];

    sampleQuestions.forEach(q => {
      const id = randomUUID();
      const question: QuestionBankItem = {
        ...q,
        id,
        timesUsed: 0,
        averageScore: null,
        keywords: (q.keywords as string[]) || null,
        topics: (q.topics as string[]) || null,
        evaluationCriteria: q.evaluationCriteria || null,
        expectedAnswerLength: null,
        isActive: q.isActive ?? true,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      this.questionBank.set(id, question);
    });
  }

  // Candidate management
  async getCandidate(id: string): Promise<Candidate | undefined> {
    return this.candidates.get(id);
  }

  async getCandidateByEmail(email: string): Promise<Candidate | undefined> {
    return Array.from(this.candidates.values()).find(
      (candidate) => candidate.email === email,
    );
  }

  async createCandidate(insertCandidate: InsertCandidate): Promise<Candidate> {
    const id = randomUUID();
    const candidate: Candidate = {
      name: insertCandidate.name,
      email: insertCandidate.email,
      phone: insertCandidate.phone || null,
      resumeText: insertCandidate.resumeText || null,
      skills: (insertCandidate.skills as string[]) || null,
      experience: insertCandidate.experience || null,
      education: insertCandidate.education || null,
      resumeMetadata: insertCandidate.resumeMetadata || null,
      finalScore: insertCandidate.finalScore || null,
      summary: insertCandidate.summary || null,
      interviewFeedback: insertCandidate.interviewFeedback || null,
      strengths: (insertCandidate.strengths as string[]) || null,
      weaknesses: (insertCandidate.weaknesses as string[]) || null,
      status: insertCandidate.status || "not_started",
      id,
      createdAt: new Date(),
      completedAt: null,
      lastActiveAt: new Date(),
    };
    this.candidates.set(id, candidate);
    return candidate;
  }

  async updateCandidate(id: string, updates: Partial<InsertCandidate>): Promise<Candidate | undefined> {
    const candidate = this.candidates.get(id);
    if (!candidate) return undefined;
    
    const updatedCandidate: Candidate = {
      ...candidate,
      name: updates.name !== undefined ? updates.name : candidate.name,
      email: updates.email !== undefined ? updates.email : candidate.email,
      phone: updates.phone !== undefined ? updates.phone : candidate.phone,
      resumeText: updates.resumeText !== undefined ? updates.resumeText : candidate.resumeText,
      skills: updates.skills !== undefined ? (updates.skills as string[]) : candidate.skills,
      experience: updates.experience !== undefined ? updates.experience : candidate.experience,
      education: updates.education !== undefined ? updates.education : candidate.education,
      resumeMetadata: updates.resumeMetadata !== undefined ? updates.resumeMetadata : candidate.resumeMetadata,
      finalScore: updates.finalScore !== undefined ? updates.finalScore : candidate.finalScore,
      summary: updates.summary !== undefined ? updates.summary : candidate.summary,
      interviewFeedback: updates.interviewFeedback !== undefined ? updates.interviewFeedback : candidate.interviewFeedback,
      strengths: updates.strengths !== undefined ? (updates.strengths as string[]) : candidate.strengths,
      weaknesses: updates.weaknesses !== undefined ? (updates.weaknesses as string[]) : candidate.weaknesses,
      status: updates.status !== undefined ? updates.status : candidate.status,
      lastActiveAt: new Date(),
    };
    this.candidates.set(id, updatedCandidate);
    return updatedCandidate;
  }

  async getAllCandidates(): Promise<Candidate[]> {
    return Array.from(this.candidates.values());
  }

  async getCandidatesByStatus(status: InterviewStatus): Promise<Candidate[]> {
    return Array.from(this.candidates.values()).filter(
      (candidate) => candidate.status === status,
    );
  }

  // Interview session management
  async getInterviewSession(id: string): Promise<InterviewSession | undefined> {
    return this.interviewSessions.get(id);
  }

  async getSessionsByCandidate(candidateId: string): Promise<InterviewSession[]> {
    return Array.from(this.interviewSessions.values()).filter(
      (session) => session.candidateId === candidateId,
    );
  }

  async createInterviewSession(insertSession: InsertInterviewSession): Promise<InterviewSession> {
    const id = randomUUID();
    const session: InterviewSession = {
      candidateId: insertSession.candidateId,
      status: insertSession.status || "active",
      currentQuestionIndex: insertSession.currentQuestionIndex || null,
      totalQuestions: insertSession.totalQuestions,
      totalTimeSpent: insertSession.totalTimeSpent || null,
      questionCategories: (insertSession.questionCategories as QuestionCategory[]) || null,
      difficultyDistribution: insertSession.difficultyDistribution || null,
      sessionData: insertSession.sessionData || null,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
      sessionStartedAt: new Date(),
      sessionPausedAt: null,
      sessionCompletedAt: null,
    };
    this.interviewSessions.set(id, session);
    return session;
  }

  async updateInterviewSession(id: string, updates: Partial<InsertInterviewSession>): Promise<InterviewSession | undefined> {
    const session = this.interviewSessions.get(id);
    if (!session) return undefined;
    
    const updatedSession: InterviewSession = {
      ...session,
      candidateId: updates.candidateId || session.candidateId,
      status: updates.status || session.status,
      currentQuestionIndex: updates.currentQuestionIndex !== undefined ? updates.currentQuestionIndex : session.currentQuestionIndex,
      totalQuestions: updates.totalQuestions || session.totalQuestions,
      totalTimeSpent: updates.totalTimeSpent !== undefined ? updates.totalTimeSpent : session.totalTimeSpent,
      questionCategories: updates.questionCategories !== undefined ? (updates.questionCategories as QuestionCategory[]) : session.questionCategories,
      difficultyDistribution: updates.difficultyDistribution !== undefined ? updates.difficultyDistribution : session.difficultyDistribution,
      sessionData: updates.sessionData !== undefined ? updates.sessionData : session.sessionData,
      updatedAt: new Date(),
    };
    this.interviewSessions.set(id, updatedSession);
    return updatedSession;
  }

  async getActiveSession(candidateId: string): Promise<InterviewSession | undefined> {
    return Array.from(this.interviewSessions.values()).find(
      (session) => session.candidateId === candidateId && session.status === "active",
    );
  }

  // Chat message management
  async getChatMessage(id: string): Promise<ChatMessage | undefined> {
    return this.chatMessages.get(id);
  }

  async getMessagesByCandidate(candidateId: string): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter((message) => message.candidateId === candidateId)
      .sort((a, b) => (a.timestamp && b.timestamp) ? a.timestamp.getTime() - b.timestamp.getTime() : 0);
  }

  async getMessagesBySession(sessionId: string): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter((message) => message.sessionId === sessionId)
      .sort((a, b) => (a.timestamp && b.timestamp) ? a.timestamp.getTime() - b.timestamp.getTime() : 0);
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const message: ChatMessage = {
      candidateId: insertMessage.candidateId,
      sessionId: insertMessage.sessionId || null,
      sender: insertMessage.sender,
      content: insertMessage.content,
      messageType: insertMessage.messageType || null,
      metadata: insertMessage.metadata || null,
      id,
      timestamp: new Date(),
    };
    this.chatMessages.set(id, message);
    return message;
  }

  async getLatestMessages(candidateId: string, limit: number): Promise<ChatMessage[]> {
    const messages = await this.getMessagesByCandidate(candidateId);
    return messages.slice(-limit);
  }

  // Question bank management
  async getQuestion(id: string): Promise<QuestionBankItem | undefined> {
    return this.questionBank.get(id);
  }

  async getAllQuestions(): Promise<QuestionBankItem[]> {
    return Array.from(this.questionBank.values()).filter(q => q.isActive);
  }

  async getQuestionsByCategory(category: QuestionCategory): Promise<QuestionBankItem[]> {
    return Array.from(this.questionBank.values()).filter(
      (question) => question.category === category && question.isActive,
    );
  }

  async getQuestionsByDifficulty(difficulty: QuestionDifficulty): Promise<QuestionBankItem[]> {
    return Array.from(this.questionBank.values()).filter(
      (question) => question.difficulty === difficulty && question.isActive,
    );
  }

  async createQuestion(insertQuestion: InsertQuestionBankItem): Promise<QuestionBankItem> {
    const id = randomUUID();
    const question: QuestionBankItem = {
      text: insertQuestion.text,
      category: insertQuestion.category,
      difficulty: insertQuestion.difficulty,
      timeLimit: insertQuestion.timeLimit,
      maxScore: insertQuestion.maxScore,
      keywords: (insertQuestion.keywords as string[]) || null,
      expectedAnswerLength: insertQuestion.expectedAnswerLength || null,
      topics: (insertQuestion.topics as string[]) || null,
      evaluationCriteria: insertQuestion.evaluationCriteria || null,
      isActive: insertQuestion.isActive !== undefined ? insertQuestion.isActive : true,
      id,
      timesUsed: 0,
      averageScore: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.questionBank.set(id, question);
    return question;
  }

  async updateQuestion(id: string, updates: Partial<InsertQuestionBankItem>): Promise<QuestionBankItem | undefined> {
    const question = this.questionBank.get(id);
    if (!question) return undefined;
    
    const updatedQuestion: QuestionBankItem = {
      ...question,
      text: updates.text || question.text,
      category: updates.category || question.category,
      difficulty: updates.difficulty || question.difficulty,
      timeLimit: updates.timeLimit || question.timeLimit,
      maxScore: updates.maxScore || question.maxScore,
      keywords: updates.keywords !== undefined ? (updates.keywords as string[]) : question.keywords,
      expectedAnswerLength: updates.expectedAnswerLength !== undefined ? updates.expectedAnswerLength : question.expectedAnswerLength,
      topics: updates.topics !== undefined ? (updates.topics as string[]) : question.topics,
      evaluationCriteria: updates.evaluationCriteria !== undefined ? updates.evaluationCriteria : question.evaluationCriteria,
      isActive: updates.isActive !== undefined ? updates.isActive : question.isActive,
      updatedAt: new Date(),
    };
    this.questionBank.set(id, updatedQuestion);
    return updatedQuestion;
  }

  async getRandomQuestions(categories: QuestionCategory[], difficulties: QuestionDifficulty[], count: number): Promise<QuestionBankItem[]> {
    const filtered = Array.from(this.questionBank.values()).filter(
      (question) => 
        question.isActive &&
        categories.includes(question.category as QuestionCategory) &&
        difficulties.includes(question.difficulty as QuestionDifficulty),
    );
    
    // Shuffle and take the requested count
    const shuffled = filtered.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  // Interview answer management
  async getInterviewAnswer(id: string): Promise<InterviewAnswer | undefined> {
    return this.interviewAnswers.get(id);
  }

  async getAnswersByCandidate(candidateId: string): Promise<InterviewAnswer[]> {
    return Array.from(this.interviewAnswers.values())
      .filter((answer) => answer.candidateId === candidateId)
      .sort((a, b) => a.questionIndex - b.questionIndex);
  }

  async getAnswersBySession(sessionId: string): Promise<InterviewAnswer[]> {
    return Array.from(this.interviewAnswers.values())
      .filter((answer) => answer.sessionId === sessionId)
      .sort((a, b) => a.questionIndex - b.questionIndex);
  }

  async createInterviewAnswer(insertAnswer: InsertInterviewAnswer): Promise<InterviewAnswer> {
    const id = randomUUID();
    const answer: InterviewAnswer = {
      candidateId: insertAnswer.candidateId,
      sessionId: insertAnswer.sessionId,
      questionId: insertAnswer.questionId || null,
      questionIndex: insertAnswer.questionIndex,
      question: insertAnswer.question,
      answer: insertAnswer.answer || null,
      difficulty: insertAnswer.difficulty,
      category: insertAnswer.category,
      timeLimit: insertAnswer.timeLimit,
      timeUsed: insertAnswer.timeUsed || null,
      score: insertAnswer.score || null,
      maxScore: insertAnswer.maxScore,
      aiEvaluation: insertAnswer.aiEvaluation || null,
      answerMetadata: insertAnswer.answerMetadata || null,
      isSkipped: insertAnswer.isSkipped !== undefined ? insertAnswer.isSkipped : false,
      timeExpired: insertAnswer.timeExpired !== undefined ? insertAnswer.timeExpired : false,
      id,
      startedAt: new Date(),
      answeredAt: insertAnswer.answer ? new Date() : null,
    };
    this.interviewAnswers.set(id, answer);
    return answer;
  }

  async updateInterviewAnswer(id: string, updates: Partial<InsertInterviewAnswer>): Promise<InterviewAnswer | undefined> {
    const answer = this.interviewAnswers.get(id);
    if (!answer) return undefined;
    
    const updatedAnswer: InterviewAnswer = {
      ...answer,
      candidateId: updates.candidateId !== undefined ? updates.candidateId : answer.candidateId,
      sessionId: updates.sessionId !== undefined ? updates.sessionId : answer.sessionId,
      questionId: updates.questionId !== undefined ? updates.questionId : answer.questionId,
      questionIndex: updates.questionIndex || answer.questionIndex,
      question: updates.question || answer.question,
      answer: updates.answer !== undefined ? updates.answer : answer.answer,
      difficulty: updates.difficulty || answer.difficulty,
      category: updates.category || answer.category,
      timeLimit: updates.timeLimit || answer.timeLimit,
      timeUsed: updates.timeUsed !== undefined ? updates.timeUsed : answer.timeUsed,
      score: updates.score !== undefined ? updates.score : answer.score,
      maxScore: updates.maxScore || answer.maxScore,
      aiEvaluation: updates.aiEvaluation !== undefined ? updates.aiEvaluation : answer.aiEvaluation,
      answerMetadata: updates.answerMetadata !== undefined ? updates.answerMetadata : answer.answerMetadata,
      isSkipped: updates.isSkipped !== undefined ? updates.isSkipped : answer.isSkipped,
      timeExpired: updates.timeExpired !== undefined ? updates.timeExpired : answer.timeExpired,
      answeredAt: updates.answer && !answer.answeredAt ? new Date() : answer.answeredAt,
    };
    this.interviewAnswers.set(id, updatedAnswer);
    return updatedAnswer;
  }

  // Analytics management
  async getCandidateAnalytics(candidateId: string): Promise<CandidateAnalytics | undefined> {
    return Array.from(this.candidateAnalytics.values()).find(
      (analytics) => analytics.candidateId === candidateId,
    );
  }

  async createCandidateAnalytics(insertAnalytics: InsertCandidateAnalytics): Promise<CandidateAnalytics> {
    const id = randomUUID();
    const analytics: CandidateAnalytics = {
      candidateId: insertAnalytics.candidateId,
      sessionId: insertAnalytics.sessionId,
      totalScore: insertAnalytics.totalScore,
      maxPossibleScore: insertAnalytics.maxPossibleScore,
      percentageScore: insertAnalytics.percentageScore,
      categoryScores: insertAnalytics.categoryScores || null,
      difficultyScores: insertAnalytics.difficultyScores || null,
      totalTimeSpent: insertAnalytics.totalTimeSpent,
      averageTimePerQuestion: insertAnalytics.averageTimePerQuestion || null,
      timeEfficiency: insertAnalytics.timeEfficiency || null,
      questionsSkipped: insertAnalytics.questionsSkipped || null,
      questionsTimedOut: insertAnalytics.questionsTimedOut || null,
      sessionPauses: insertAnalytics.sessionPauses || null,
      percentileRank: insertAnalytics.percentileRank || null,
      strengths: (insertAnalytics.strengths as string[]) || null,
      improvementAreas: (insertAnalytics.improvementAreas as string[]) || null,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.candidateAnalytics.set(id, analytics);
    return analytics;
  }

  async updateCandidateAnalytics(id: string, updates: Partial<InsertCandidateAnalytics>): Promise<CandidateAnalytics | undefined> {
    const analytics = this.candidateAnalytics.get(id);
    if (!analytics) return undefined;
    
    const updatedAnalytics: CandidateAnalytics = {
      ...analytics,
      candidateId: updates.candidateId || analytics.candidateId,
      sessionId: updates.sessionId || analytics.sessionId,
      totalScore: updates.totalScore || analytics.totalScore,
      maxPossibleScore: updates.maxPossibleScore || analytics.maxPossibleScore,
      percentageScore: updates.percentageScore || analytics.percentageScore,
      categoryScores: updates.categoryScores !== undefined ? updates.categoryScores : analytics.categoryScores,
      difficultyScores: updates.difficultyScores !== undefined ? updates.difficultyScores : analytics.difficultyScores,
      totalTimeSpent: updates.totalTimeSpent || analytics.totalTimeSpent,
      averageTimePerQuestion: updates.averageTimePerQuestion !== undefined ? updates.averageTimePerQuestion : analytics.averageTimePerQuestion,
      timeEfficiency: updates.timeEfficiency !== undefined ? updates.timeEfficiency : analytics.timeEfficiency,
      questionsSkipped: updates.questionsSkipped !== undefined ? updates.questionsSkipped : analytics.questionsSkipped,
      questionsTimedOut: updates.questionsTimedOut !== undefined ? updates.questionsTimedOut : analytics.questionsTimedOut,
      sessionPauses: updates.sessionPauses !== undefined ? updates.sessionPauses : analytics.sessionPauses,
      percentileRank: updates.percentileRank !== undefined ? updates.percentileRank : analytics.percentileRank,
      strengths: updates.strengths !== undefined ? (updates.strengths as string[]) : analytics.strengths,
      improvementAreas: updates.improvementAreas !== undefined ? (updates.improvementAreas as string[]) : analytics.improvementAreas,
      updatedAt: new Date(),
    };
    this.candidateAnalytics.set(id, updatedAnalytics);
    return updatedAnalytics;
  }

  async getSystemAnalytics(dateRange: string, periodStart: Date, periodEnd: Date): Promise<SystemAnalytics | undefined> {
    return Array.from(this.systemAnalytics.values()).find(
      (analytics) => 
        analytics.dateRange === dateRange &&
        analytics.periodStart?.getTime() === periodStart.getTime() &&
        analytics.periodEnd?.getTime() === periodEnd.getTime(),
    );
  }

  async createSystemAnalytics(insertAnalytics: InsertSystemAnalytics): Promise<SystemAnalytics> {
    const id = randomUUID();
    const analytics: SystemAnalytics = {
      dateRange: insertAnalytics.dateRange,
      periodStart: insertAnalytics.periodStart,
      periodEnd: insertAnalytics.periodEnd,
      totalCandidates: insertAnalytics.totalCandidates || null,
      completedInterviews: insertAnalytics.completedInterviews || null,
      averageScore: insertAnalytics.averageScore || null,
      averageCompletionTime: insertAnalytics.averageCompletionTime || null,
      scoreDistribution: insertAnalytics.scoreDistribution || null,
      questionAnalytics: insertAnalytics.questionAnalytics || null,
      categoryAnalytics: insertAnalytics.categoryAnalytics || null,
      id,
      createdAt: new Date(),
    };
    this.systemAnalytics.set(id, analytics);
    return analytics;
  }

  // Complex queries
  async getCandidateWithFullData(candidateId: string): Promise<{
    candidate: Candidate;
    sessions: InterviewSession[];
    messages: ChatMessage[];
    answers: InterviewAnswer[];
    analytics?: CandidateAnalytics;
  } | undefined> {
    const candidate = await this.getCandidate(candidateId);
    if (!candidate) return undefined;

    const sessions = await this.getSessionsByCandidate(candidateId);
    const messages = await this.getMessagesByCandidate(candidateId);
    const answers = await this.getAnswersByCandidate(candidateId);
    const analytics = await this.getCandidateAnalytics(candidateId);

    return {
      candidate,
      sessions,
      messages,
      answers,
      analytics,
    };
  }

  async getLeaderboard(limit: number): Promise<{
    candidate: Candidate;
    analytics: CandidateAnalytics;
  }[]> {
    const analyticsWithCandidates = await Promise.all(
      Array.from(this.candidateAnalytics.values()).map(async (analytics) => {
        const candidate = await this.getCandidate(analytics.candidateId);
        return candidate ? { candidate, analytics } : null;
      })
    );

    return analyticsWithCandidates
      .filter((item): item is { candidate: Candidate; analytics: CandidateAnalytics } => item !== null)
      .sort((a, b) => b.analytics.totalScore - a.analytics.totalScore)
      .slice(0, limit);
  }

  async getPerformanceStats(): Promise<{
    totalCandidates: number;
    completedInterviews: number;
    averageScore: number;
    scoreDistribution: Record<string, number>;
  }> {
    const allCandidates = await this.getAllCandidates();
    const completedCandidates = allCandidates.filter(c => c.status === 'completed');
    const allAnalytics = Array.from(this.candidateAnalytics.values());
    
    const totalScore = allAnalytics.reduce((sum, analytics) => sum + analytics.totalScore, 0);
    const averageScore = allAnalytics.length > 0 ? totalScore / allAnalytics.length : 0;
    
    const scoreDistribution = allAnalytics.reduce((dist, analytics) => {
      const percentage = analytics.percentageScore;
      if (percentage >= 90) dist['90-100']++;
      else if (percentage >= 80) dist['80-89']++;
      else if (percentage >= 70) dist['70-79']++;
      else if (percentage >= 60) dist['60-69']++;
      else dist['0-59']++;
      return dist;
    }, { '90-100': 0, '80-89': 0, '70-79': 0, '60-69': 0, '0-59': 0 });

    return {
      totalCandidates: allCandidates.length,
      completedInterviews: completedCandidates.length,
      averageScore,
      scoreDistribution,
    };
  }
}

export const storage = new MemStorage();
