import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { resumeParser } from "./resumeParser";
import { aiService } from "./aiService";
import {
  rateLimitMiddleware,
  aiRateLimit,
  uploadRateLimit,
  sensitiveRateLimit,
  apiKeyAuth,
  sensitiveEndpointAuth,
  requestTimeout,
  securityHeaders,
  securityLogger
} from "./middleware";
import multer from "multer";
import {
  insertCandidateSchema,
  startInterviewSchema,
  submitAnswerSchema,
  chatMessageSchema,
  candidatesQuerySchema,
  dashboardStatsSchema,
  insertInterviewSessionSchema,
  insertChatMessageSchema,
  insertInterviewAnswerSchema,
  type ApiResponse,
  type InterviewSessionResponse,
  type ChatResponse,
  type DashboardStats,
  type QuestionCategory,
  type QuestionDifficulty
} from "@shared/schema";
import { z } from "zod";

// Secure error logging helper to prevent information leakage
function logSecureError(context: string, error: unknown, additionalData?: Record<string, any>) {
  const errorData = {
    context,
    timestamp: new Date().toISOString(),
    errorType: error instanceof Error ? error.constructor.name : typeof error,
    message: error instanceof Error ? error.message : 'Unknown error',
    ...additionalData
  };
  
  // Log structured data without stack traces
  console.error('Secure Error Log:', errorData);
}

// AI Service is now initialized in the separate aiService module

// Configure multer for file uploads with enhanced security
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 1 // Only allow 1 file at a time
  },
  fileFilter: (req, file, cb) => {
    // Allow only PDF and DOCX files
    const allowedMimes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and DOCX files are allowed'));
    }
  }
});

// AI Service is now imported from separate module

export async function registerRoutes(app: Express): Promise<Server> {
  // Apply global security middleware
  app.use(securityHeaders);
  app.use(securityLogger);
  app.use(requestTimeout(30000)); // 30 second timeout for all requests
  
  // Resume upload and parsing endpoint (existing functionality)
  app.post('/api/upload-resume', uploadRateLimit, upload.single('resume'), async (req, res) => {
    try {
      // Validate file upload
      if (!req.file) {
        return res.status(400).json({
          error: 'No file uploaded',
          message: 'Please upload a PDF or DOCX resume file'
        });
      }

      // Validate file type
      const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowedTypes.includes(req.file.mimetype)) {
        return res.status(400).json({
          error: 'Invalid file type',
          message: 'Only PDF and DOCX files are supported'
        });
      }

      // Parse the resume
      const parsedData = await resumeParser.parseResume(req.file.buffer, req.file.originalname);

      // Create candidate data structure matching schema
      const candidateData = {
        name: parsedData.name || 'Unknown',
        email: parsedData.email || '',
        phone: parsedData.phone || '',
        resumeText: parsedData.fullText,
        skills: parsedData.skills,
        experience: parsedData.experience,
        education: parsedData.education,
        resumeMetadata: parsedData.resumeMetadata,
        status: 'collecting_info' as const
      };

      // Validate the candidate data against schema
      const validatedData = insertCandidateSchema.parse(candidateData);

      // Save to storage
      const candidate = await storage.createCandidate(validatedData);

      // Return structured response
      res.json({
        success: true,
        candidate: {
          id: candidate.id,
          name: candidate.name,
          email: candidate.email,
          phone: candidate.phone,
          skills: candidate.skills || [],
          experience: candidate.experience || [],
          education: candidate.education || [],
          resumeMetadata: candidate.resumeMetadata || {},
          status: candidate.status
        },
        extractedData: {
          name: parsedData.name,
          email: parsedData.email,
          phone: parsedData.phone,
          skills: parsedData.skills,
          experience: parsedData.experience,
          education: parsedData.education,
          metadata: parsedData.resumeMetadata
        },
        message: 'Resume parsed successfully'
      });

    } catch (error) {
      logSecureError('resume_upload', error, { 
        fileType: req.file?.mimetype,
        fileSize: req.file?.size 
      });
      
      // Handle specific error types
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          error: 'Validation error',
          message: 'Invalid resume data format',
          details: error.errors
        });
      }

      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            error: 'File too large',
            message: 'Resume file must be under 10MB'
          });
        }
        return res.status(400).json({
          error: 'Upload error',
          message: error.message
        });
      }

      // Generic error handling
      res.status(500).json({
        error: 'Processing failed',
        message: error instanceof Error ? error.message : 'Failed to process resume'
      });
    }
  });

  // 1. POST /api/interview/start - Start a new interview session
  app.post('/api/interview/start', apiKeyAuth, rateLimitMiddleware(), async (req, res) => {
    try {
      // Safe logging - only log non-sensitive metadata
      console.log('Starting interview:', {
        candidateId: req.body?.candidateId || 'unknown',
        categoriesCount: req.body?.categories?.length || 0,
        totalQuestions: req.body?.totalQuestions || 0,
        timestamp: new Date().toISOString(),
        ip: req.ip
      });
      const validatedData = startInterviewSchema.parse(req.body);
      
      // Verify candidate exists
      const candidate = await storage.getCandidate(validatedData.candidateId);
      if (!candidate) {
        return res.status(404).json({
          success: false,
          error: 'Candidate not found',
          message: 'No candidate found with the provided ID'
        });
      }

      // Check for existing active session
      const existingSession = await storage.getActiveSession(validatedData.candidateId);
      if (existingSession) {
        return res.status(400).json({
          success: false,
          error: 'Active session exists',
          message: 'Candidate already has an active interview session'
        });
      }

      // Get questions for the interview
      const questions = await storage.getRandomQuestions(
        validatedData.categories,
        ['easy', 'medium', 'hard'],
        validatedData.totalQuestions
      );

      if (questions.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No questions available',
          message: 'No questions found for the specified categories'
        });
      }

      // Create interview session
      const sessionData = {
        candidateId: validatedData.candidateId,
        totalQuestions: questions.length,
        questionCategories: validatedData.categories,
        difficultyDistribution: validatedData.difficultyDistribution,
        sessionData: {
          currentQuestion: {
            id: questions[0].id,
            startedAt: new Date().toISOString(),
            timeLimit: questions[0].timeLimit
          },
          completedQuestions: [],
        }
      };

      const session = await storage.createInterviewSession(sessionData);
      
      // Update candidate status
      await storage.updateCandidate(validatedData.candidateId, { status: 'in_progress' });

      // Create initial system message
      await storage.createChatMessage({
        candidateId: validatedData.candidateId,
        sessionId: session.id,
        sender: 'bot',
        content: `Welcome to your interview! We'll start with ${questions.length} questions. Take your time and feel free to ask for clarification. Good luck!`,
        messageType: 'system'
      });

      const response: ApiResponse<InterviewSessionResponse> = {
        success: true,
        data: {
          session,
          candidate,
          currentQuestion: questions[0],
          progress: {
            questionsCompleted: 0,
            totalQuestions: questions.length,
            timeSpent: 0,
            isComplete: false
          },
          nextQuestion: questions[1] || undefined
        },
        message: 'Interview session started successfully'
      };

      res.json(response);
    } catch (error) {
      logSecureError('start_interview', error, {
        candidateId: req.body?.candidateId || 'unknown',
        ip: req.ip
      });
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Validation error',
          message: error.errors.map(e => e.message).join(', ')
        });
      }

      res.status(500).json({
        success: false,
        error: 'Failed to start interview',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // 2. POST /api/interview/submit-answer - Submit answer and get next question
  app.post('/api/interview/submit-answer', apiKeyAuth, aiRateLimit, async (req, res) => {
    try {
      // Safe logging - only log non-sensitive metadata
      console.log('Submitting answer:', {
        sessionId: req.body?.sessionId || 'unknown',
        questionIndex: req.body?.questionIndex || 0,
        timeUsed: req.body?.timeUsed || 0,
        isSkipped: req.body?.isSkipped || false,
        hasAnswer: Boolean(req.body?.answer),
        answerLength: req.body?.answer?.length || 0,
        timestamp: new Date().toISOString(),
        ip: req.ip
      });
      const validatedData = submitAnswerSchema.parse(req.body);

      // Get session and validate
      const session = await storage.getInterviewSession(validatedData.sessionId);
      if (!session) {
        return res.status(404).json({
          success: false,
          error: 'Session not found',
          message: 'Interview session not found'
        });
      }

      if (session.status !== 'active') {
        return res.status(400).json({
          success: false,
          error: 'Session not active',
          message: 'Interview session is not active'
        });
      }

      // Get all questions for this session
      const allQuestions = await storage.getRandomQuestions(
        session.questionCategories as QuestionCategory[] || ['javascript'],
        ['easy', 'medium', 'hard'],
        session.totalQuestions
      );

      const currentQuestion = allQuestions[validatedData.questionIndex];
      if (!currentQuestion) {
        return res.status(400).json({
          success: false,
          error: 'Invalid question index',
          message: 'Question not found for this index'
        });
      }

      let scoreData = null;
      if (validatedData.answer && !validatedData.isSkipped) {
        // Score the answer using AI
        scoreData = await aiService.scoreAnswer(
          currentQuestion.text,
          validatedData.answer,
          currentQuestion.maxScore,
          currentQuestion.category as QuestionCategory,
          currentQuestion.difficulty as QuestionDifficulty,
          currentQuestion.evaluationCriteria
        );
      }

      // Save the answer
      const answerData = {
        candidateId: session.candidateId,
        sessionId: validatedData.sessionId,
        questionId: currentQuestion.id,
        questionIndex: validatedData.questionIndex,
        question: currentQuestion.text,
        answer: validatedData.answer || null,
        difficulty: currentQuestion.difficulty,
        category: currentQuestion.category,
        timeLimit: currentQuestion.timeLimit,
        timeUsed: validatedData.timeUsed,
        maxScore: currentQuestion.maxScore,
        score: scoreData?.score || 0,
        aiEvaluation: scoreData?.aiEvaluation || null,
        answerMetadata: scoreData?.answerMetadata || null,
        isSkipped: validatedData.isSkipped,
        timeExpired: validatedData.timeUsed >= currentQuestion.timeLimit
      };

      await storage.createInterviewAnswer(answerData);

      // Determine if interview is complete
      const nextQuestionIndex = validatedData.questionIndex + 1;
      const isComplete = nextQuestionIndex >= session.totalQuestions;
      const nextQuestion = !isComplete ? allQuestions[nextQuestionIndex] : null;

      // Update session
      const sessionUpdates: any = {
        currentQuestionIndex: nextQuestionIndex,
        totalTimeSpent: (session.totalTimeSpent || 0) + validatedData.timeUsed,
        sessionData: {
          ...session.sessionData,
          completedQuestions: [...(session.sessionData?.completedQuestions || []), currentQuestion.id],
          currentQuestion: nextQuestion ? {
            id: nextQuestion.id,
            startedAt: new Date().toISOString(),
            timeLimit: nextQuestion.timeLimit
          } : undefined
        }
      };

      if (isComplete) {
        sessionUpdates.status = 'completed';
        sessionUpdates.sessionCompletedAt = new Date();
      }

      const updatedSession = await storage.updateInterviewSession(validatedData.sessionId, sessionUpdates);

      // If complete, calculate final score and update candidate
      if (isComplete) {
        const allAnswers = await storage.getAnswersBySession(validatedData.sessionId);
        const totalScore = allAnswers.reduce((sum, answer) => sum + (answer.score || 0), 0);
        const maxPossibleScore = allAnswers.reduce((sum, answer) => sum + answer.maxScore, 0);
        const finalScore = maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 100) : 0;

        await storage.updateCandidate(session.candidateId, {
          status: 'completed',
          finalScore,
          completedAt: new Date()
        });

        // Create completion message
        await storage.createChatMessage({
          candidateId: session.candidateId,
          sessionId: validatedData.sessionId,
          sender: 'bot',
          content: `Congratulations! You've completed the interview. Your final score is ${finalScore}%. Thank you for your time!`,
          messageType: 'system'
        });
      }

      const candidate = await storage.getCandidate(session.candidateId);

      const response: ApiResponse<InterviewSessionResponse> = {
        success: true,
        data: {
          session: updatedSession!,
          candidate: candidate!,
          currentQuestion: nextQuestion || undefined,
          progress: {
            questionsCompleted: nextQuestionIndex,
            totalQuestions: session.totalQuestions,
            timeSpent: sessionUpdates.totalTimeSpent,
            isComplete
          },
          nextQuestion: isComplete ? undefined : (nextQuestionIndex + 1 < session.totalQuestions ? allQuestions[nextQuestionIndex + 1] : undefined)
        },
        message: isComplete ? 'Interview completed successfully' : 'Answer submitted successfully'
      };

      res.json(response);
    } catch (error) {
      logSecureError('submit_answer', error, {
        sessionId: req.body?.sessionId || 'unknown',
        questionIndex: req.body?.questionIndex || 0,
        ip: req.ip
      });
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Validation error',
          message: error.errors.map(e => e.message).join(', ')
        });
      }

      res.status(500).json({
        success: false,
        error: 'Failed to submit answer',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // 3. GET /api/interview/session/:sessionId - Get session state
  app.get('/api/interview/session/:sessionId', apiKeyAuth, rateLimitMiddleware(), async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      
      const session = await storage.getInterviewSession(sessionId);
      if (!session) {
        return res.status(404).json({
          success: false,
          error: 'Session not found',
          message: 'Interview session not found'
        });
      }

      const candidate = await storage.getCandidate(session.candidateId);
      if (!candidate) {
        return res.status(404).json({
          success: false,
          error: 'Candidate not found',
          message: 'Candidate associated with session not found'
        });
      }

      // Get current question
      let currentQuestion = null;
      if (session.status === 'active' && session.currentQuestionIndex !== null && session.currentQuestionIndex < session.totalQuestions) {
        const allQuestions = await storage.getRandomQuestions(
          session.questionCategories as QuestionCategory[] || ['javascript'],
          ['easy', 'medium', 'hard'],
          session.totalQuestions
        );
        currentQuestion = allQuestions[session.currentQuestionIndex] || null;
      }

      const response: ApiResponse<InterviewSessionResponse> = {
        success: true,
        data: {
          session,
          candidate,
          currentQuestion: currentQuestion || undefined,
          progress: {
            questionsCompleted: session.currentQuestionIndex || 0,
            totalQuestions: session.totalQuestions,
            timeSpent: session.totalTimeSpent || 0,
            isComplete: session.status === 'completed'
          }
        }
      };

      res.json(response);
    } catch (error) {
      logSecureError('get_session', error, {
        sessionId: req.params.sessionId,
        ip: req.ip
      });
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve session',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // 4. POST /api/interview/chat - Handle chat messages
  app.post('/api/interview/chat', apiKeyAuth, aiRateLimit, async (req, res) => {
    try {
      // Safe logging - only log non-sensitive metadata
      console.log('Chat message received:', {
        sessionId: req.body?.sessionId || 'unknown',
        messageLength: req.body?.message?.length || 0,
        hasMetadata: Boolean(req.body?.metadata),
        timestamp: new Date().toISOString(),
        ip: req.ip
      });
      const validatedData = chatMessageSchema.parse(req.body);

      // Verify session exists
      const session = await storage.getInterviewSession(validatedData.sessionId);
      if (!session) {
        return res.status(404).json({
          success: false,
          error: 'Session not found',
          message: 'Interview session not found'
        });
      }

      // Save user message
      const userMessage = await storage.createChatMessage({
        candidateId: session.candidateId,
        sessionId: validatedData.sessionId,
        sender: 'user',
        content: validatedData.message,
        messageType: 'chat',
        metadata: validatedData.metadata
      });

      // Generate AI response
      const sessionContext = {
        currentQuestionIndex: session.currentQuestionIndex,
        totalQuestions: session.totalQuestions,
        status: session.status
      };

      const aiResponseContent = await aiService.generateChatResponse(validatedData.message, sessionContext);

      // Save bot response
      const botMessage = await storage.createChatMessage({
        candidateId: session.candidateId,
        sessionId: validatedData.sessionId,
        sender: 'bot',
        content: aiResponseContent,
        messageType: 'chat'
      });

      const response: ApiResponse<ChatResponse> = {
        success: true,
        data: {
          message: botMessage,
          sessionUpdated: false,
          nextAction: 'continue'
        },
        message: 'Chat message processed successfully'
      };

      res.json(response);
    } catch (error) {
      logSecureError('chat_message', error, {
        sessionId: req.body?.sessionId || 'unknown',
        ip: req.ip
      });
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Validation error',
          message: error.errors.map(e => e.message).join(', ')
        });
      }

      res.status(500).json({
        success: false,
        error: 'Failed to process chat message',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // 5. GET /api/candidates - Get paginated candidates list (sensitive endpoint)
  app.get('/api/candidates', sensitiveEndpointAuth, sensitiveRateLimit, async (req, res) => {
    try {
      const validatedQuery = candidatesQuerySchema.parse(req.query);
      
      let allCandidates = await storage.getAllCandidates();

      // Apply status filter
      if (validatedQuery.status) {
        allCandidates = allCandidates.filter(c => c.status === validatedQuery.status);
      }

      // Apply search filter
      if (validatedQuery.search) {
        const searchTerm = validatedQuery.search.toLowerCase();
        allCandidates = allCandidates.filter(c => 
          c.name.toLowerCase().includes(searchTerm) ||
          c.email.toLowerCase().includes(searchTerm)
        );
      }

      // Apply sorting
      allCandidates.sort((a, b) => {
        const aVal = a[validatedQuery.sortBy as keyof typeof a];
        const bVal = b[validatedQuery.sortBy as keyof typeof b];
        
        if (aVal == null && bVal == null) return 0;
        if (aVal == null) return validatedQuery.sortOrder === 'asc' ? -1 : 1;
        if (bVal == null) return validatedQuery.sortOrder === 'asc' ? 1 : -1;
        
        if (aVal < bVal) return validatedQuery.sortOrder === 'asc' ? -1 : 1;
        if (aVal > bVal) return validatedQuery.sortOrder === 'asc' ? 1 : -1;
        return 0;
      });

      // Apply pagination
      const total = allCandidates.length;
      const totalPages = Math.ceil(total / validatedQuery.limit);
      const start = (validatedQuery.page - 1) * validatedQuery.limit;
      const paginatedCandidates = allCandidates.slice(start, start + validatedQuery.limit);

      const response: ApiResponse<typeof paginatedCandidates> = {
        success: true,
        data: paginatedCandidates,
        pagination: {
          page: validatedQuery.page,
          limit: validatedQuery.limit,
          total,
          totalPages
        }
      };

      res.json(response);
    } catch (error) {
      logSecureError('get_candidates', error, {
        page: req.query?.page || 1,
        limit: req.query?.limit || 10,
        ip: req.ip
      });
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Validation error',
          message: error.errors.map(e => e.message).join(', ')
        });
      }

      res.status(500).json({
        success: false,
        error: 'Failed to retrieve candidates',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // 6. GET /api/candidate/:id - Get detailed candidate information (sensitive endpoint)
  app.get('/api/candidate/:id', sensitiveEndpointAuth, sensitiveRateLimit, async (req, res) => {
    try {
      const candidateId = req.params.id;
      
      const fullData = await storage.getCandidateWithFullData(candidateId);
      if (!fullData) {
        return res.status(404).json({
          success: false,
          error: 'Candidate not found',
          message: 'No candidate found with the provided ID'
        });
      }

      const response: ApiResponse<typeof fullData> = {
        success: true,
        data: fullData
      };

      res.json(response);
    } catch (error) {
      logSecureError('get_candidate_details', error, {
        candidateId: req.params.id,
        ip: req.ip
      });
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve candidate details',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // 7. GET /api/dashboard/stats - Get dashboard statistics (sensitive endpoint)
  app.get('/api/dashboard/stats', sensitiveEndpointAuth, sensitiveRateLimit, async (req, res) => {
    try {
      const validatedQuery = dashboardStatsSchema.parse(req.query);
      
      const performanceStats = await storage.getPerformanceStats();
      const allCandidates = await storage.getAllCandidates();
      
      // Calculate score distribution
      const completedCandidates = allCandidates.filter(c => c.finalScore !== null);
      const scoreDistribution = {
        "0-25": 0,
        "26-50": 0,
        "51-75": 0,
        "76-90": 0,
        "91-100": 0
      };

      completedCandidates.forEach(candidate => {
        const score = candidate.finalScore || 0;
        if (score <= 25) scoreDistribution["0-25"]++;
        else if (score <= 50) scoreDistribution["26-50"]++;
        else if (score <= 75) scoreDistribution["51-75"]++;
        else if (score <= 90) scoreDistribution["76-90"]++;
        else scoreDistribution["91-100"]++;
      });

      // Calculate category performance (simplified)
      const categoryPerformance: Record<string, { averageScore: number; totalAttempts: number }> = {
        javascript: { averageScore: 0, totalAttempts: 0 },
        algorithms: { averageScore: 0, totalAttempts: 0 },
        react: { averageScore: 0, totalAttempts: 0 },
        node: { averageScore: 0, totalAttempts: 0 },
        typescript: { averageScore: 0, totalAttempts: 0 },
        system_design: { averageScore: 0, totalAttempts: 0 },
        general: { averageScore: 0, totalAttempts: 0 }
      };

      // Get today's activity
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const completedToday = allCandidates.filter(c => 
        c.completedAt && new Date(c.completedAt) >= today
      ).length;
      const startedToday = allCandidates.filter(c => 
        c.createdAt && new Date(c.createdAt) >= today
      ).length;

      const stats: DashboardStats = {
        overview: {
          totalCandidates: performanceStats.totalCandidates,
          completedInterviews: performanceStats.completedInterviews,
          activeInterviews: allCandidates.filter(c => c.status === 'in_progress').length,
          averageScore: performanceStats.averageScore,
          averageCompletionTime: 1800 // Default 30 minutes
        },
        scoreDistribution,
        categoryPerformance,
        recentActivity: {
          completedToday,
          startedToday,
          trend: completedToday > startedToday ? 'up' : completedToday < startedToday ? 'down' : 'stable'
        }
      };

      const response: ApiResponse<DashboardStats> = {
        success: true,
        data: stats
      };

      res.json(response);
    } catch (error) {
      logSecureError('get_dashboard_stats', error, {
        ip: req.ip
      });
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Validation error',
          message: error.errors.map(e => e.message).join(', ')
        });
      }

      res.status(500).json({
        success: false,
        error: 'Failed to retrieve dashboard statistics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Legacy endpoints for backward compatibility
  app.get('/api/candidates/:id', apiKeyAuth, sensitiveRateLimit, async (req, res) => {
    try {
      const candidate = await storage.getCandidate(req.params.id);
      
      if (!candidate) {
        return res.status(404).json({
          error: 'Candidate not found',
          message: 'No candidate found with the provided ID'
        });
      }

      res.json({
        success: true,
        candidate
      });
    } catch (error) {
      logSecureError('get_candidate_legacy', error, {
        candidateId: req.params.id,
        ip: req.ip
      });
      res.status(500).json({
        error: 'Failed to retrieve candidate',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.patch('/api/candidates/:id', sensitiveEndpointAuth, sensitiveRateLimit, async (req, res) => {
    try {
      const updates = req.body;
      const candidate = await storage.updateCandidate(req.params.id, updates);
      
      if (!candidate) {
        return res.status(404).json({
          error: 'Candidate not found',
          message: 'No candidate found with the provided ID'
        });
      }

      res.json({
        success: true,
        candidate
      });
    } catch (error) {
      logSecureError('update_candidate', error, {
        candidateId: req.params.id,
        ip: req.ip
      });
      res.status(500).json({
        error: 'Failed to update candidate',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Health check endpoint (includes AI service status)
  app.get('/api/health', async (req, res) => {
    try {
      const aiHealthCheck = await aiService.healthCheck();
      res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        message: 'Interview management service is running',
        services: {
          ai: aiHealthCheck,
          storage: 'healthy',
          security: 'enabled'
        },
        security: {
          rateLimiting: 'enabled',
          authentication: 'api-key-based',
          piiProtection: 'enabled'
        },
        endpoints: {
          'POST /api/interview/start': 'Start new interview session (rate limited)',
          'POST /api/interview/submit-answer': 'Submit answer to question (AI rate limited)',
          'GET /api/interview/session/:sessionId': 'Get session state (rate limited)',
          'POST /api/interview/chat': 'Send chat message (AI rate limited)',
          'GET /api/candidates': 'Get paginated candidates (auth required)',
          'GET /api/candidate/:id': 'Get detailed candidate info (auth required)',
          'GET /api/dashboard/stats': 'Get dashboard statistics (auth required)'
        }
      });
    } catch (error) {
      res.status(500).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        message: 'Health check failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}