import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, json, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Message types for chat
export type MessageSender = "bot" | "user";
export type QuestionDifficulty = "easy" | "medium" | "hard";
export type InterviewStatus = "not_started" | "collecting_info" | "in_progress" | "completed" | "paused";
export type QuestionCategory = "javascript" | "typescript" | "react" | "node" | "algorithms" | "system_design" | "general";
export type SessionStatus = "active" | "paused" | "completed" | "expired";

// Candidate table with enhanced resume data structure
export const candidates = pgTable("candidates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  resumeText: text("resume_text"), // Original resume text
  
  // Structured resume data
  skills: json("skills").$type<string[]>(), // Array of skills
  experience: json("experience").$type<{
    company: string;
    position: string;
    duration: string;
    description: string;
  }[]>(), // Work experience entries
  education: json("education").$type<{
    institution: string;
    degree: string;
    field: string;
    year: string;
  }[]>(), // Education entries
  resumeMetadata: json("resume_metadata").$type<{
    totalYearsExperience?: number;
    keyTechnologies?: string[];
    seniority?: "junior" | "mid" | "senior" | "lead";
    extractionConfidence?: number;
  }>(), // Metadata from AI extraction
  
  // Interview results
  finalScore: integer("final_score"),
  summary: text("summary"),
  interviewFeedback: text("interview_feedback"),
  strengths: json("strengths").$type<string[]>(),
  weaknesses: json("weaknesses").$type<string[]>(),
  
  // Status and timing
  status: text("status").notNull().default("not_started"), // InterviewStatus
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  lastActiveAt: timestamp("last_active_at").defaultNow(),
});

// Interview sessions table for detailed session management
export const interviewSessions = pgTable("interview_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  candidateId: varchar("candidate_id").notNull().references(() => candidates.id),
  status: text("status").notNull().default("active"), // SessionStatus
  currentQuestionIndex: integer("current_question_index").default(0),
  totalQuestions: integer("total_questions").notNull(),
  
  // Timing information
  sessionStartedAt: timestamp("session_started_at").defaultNow(),
  sessionPausedAt: timestamp("session_paused_at"),
  sessionCompletedAt: timestamp("session_completed_at"),
  totalTimeSpent: integer("total_time_spent").default(0), // in seconds
  
  // Session configuration
  questionCategories: json("question_categories").$type<QuestionCategory[]>(),
  difficultyDistribution: json("difficulty_distribution").$type<{
    easy: number;
    medium: number;
    hard: number;
  }>(),
  
  // Resumption support
  sessionData: json("session_data").$type<{
    currentQuestion?: {
      id: string;
      startedAt: string;
      timeLimit: number;
    };
    completedQuestions: string[];
    pauseReason?: string;
  }>(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chat messages table with enhanced session linking
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  candidateId: varchar("candidate_id").notNull().references(() => candidates.id),
  sessionId: varchar("session_id").references(() => interviewSessions.id),
  sender: text("sender").notNull(), // MessageSender
  content: text("content").notNull(),
  messageType: text("message_type").default("chat"), // "chat", "question", "system", "feedback"
  metadata: json("metadata").$type<{
    questionId?: string;
    isSystemMessage?: boolean;
    containsCode?: boolean;
    sentiment?: "positive" | "neutral" | "negative";
  }>(),
  timestamp: timestamp("timestamp").defaultNow(),
});

// Question bank for persistent question storage
export const questionBank = pgTable("question_bank", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  text: text("text").notNull(),
  category: text("category").notNull(), // QuestionCategory
  difficulty: text("difficulty").notNull(), // QuestionDifficulty
  timeLimit: integer("time_limit").notNull(), // in seconds
  maxScore: integer("max_score").notNull(),
  
  // Question metadata
  keywords: json("keywords").$type<string[]>(),
  expectedAnswerLength: integer("expected_answer_length"), // characters
  topics: json("topics").$type<string[]>(),
  
  // AI evaluation criteria
  evaluationCriteria: json("evaluation_criteria").$type<{
    keyPoints: string[];
    scoringRubric: {
      excellent: string;
      good: string;
      fair: string;
      poor: string;
    };
  }>(),
  
  // Usage statistics
  timesUsed: integer("times_used").default(0),
  averageScore: real("average_score"),
  
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enhanced interview answers with detailed tracking
export const interviewAnswers = pgTable("interview_answers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  candidateId: varchar("candidate_id").notNull().references(() => candidates.id),
  sessionId: varchar("session_id").notNull().references(() => interviewSessions.id),
  questionId: varchar("question_id").references(() => questionBank.id),
  questionIndex: integer("question_index").notNull(),
  
  // Question and answer data
  question: text("question").notNull(),
  answer: text("answer"),
  difficulty: text("difficulty").notNull(), // QuestionDifficulty
  category: text("category").notNull(), // QuestionCategory
  
  // Timing data
  timeLimit: integer("time_limit").notNull(), // in seconds
  timeUsed: integer("time_used"), // in seconds
  startedAt: timestamp("started_at").defaultNow(),
  answeredAt: timestamp("answered_at"),
  
  // Scoring data
  score: integer("score"), // points earned
  maxScore: integer("max_score").notNull(),
  aiEvaluation: json("ai_evaluation").$type<{
    strengths: string[];
    weaknesses: string[];
    suggestions: string[];
    confidenceScore: number; // 0-1
    detailedFeedback: string;
  }>(),
  
  // Answer analysis
  answerMetadata: json("answer_metadata").$type<{
    wordCount: number;
    codeBlocks: number;
    keywordsFound: string[];
    completeness: number; // 0-1
    clarity: number; // 0-1
  }>(),
  
  isSkipped: boolean("is_skipped").default(false),
  timeExpired: boolean("time_expired").default(false),
});

// Performance analytics table for aggregate statistics
export const candidateAnalytics = pgTable("candidate_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  candidateId: varchar("candidate_id").notNull().references(() => candidates.id),
  sessionId: varchar("session_id").notNull().references(() => interviewSessions.id),
  
  // Overall performance metrics
  totalScore: integer("total_score").notNull(),
  maxPossibleScore: integer("max_possible_score").notNull(),
  percentageScore: real("percentage_score").notNull(),
  
  // Category-wise performance
  categoryScores: json("category_scores").$type<Record<QuestionCategory, {
    score: number;
    maxScore: number;
    questionsAttempted: number;
  }>>(),
  
  // Difficulty-wise performance
  difficultyScores: json("difficulty_scores").$type<{
    easy: { score: number; maxScore: number; count: number; };
    medium: { score: number; maxScore: number; count: number; };
    hard: { score: number; maxScore: number; count: number; };
  }>(),
  
  // Timing analytics
  totalTimeSpent: integer("total_time_spent").notNull(), // in seconds
  averageTimePerQuestion: real("average_time_per_question"),
  timeEfficiency: real("time_efficiency"), // time used / time allocated
  
  // Behavioral analytics
  questionsSkipped: integer("questions_skipped").default(0),
  questionsTimedOut: integer("questions_timed_out").default(0),
  sessionPauses: integer("session_pauses").default(0),
  
  // Ranking and comparison
  percentileRank: real("percentile_rank"), // compared to other candidates
  strengths: json("strengths").$type<string[]>(),
  improvementAreas: json("improvement_areas").$type<string[]>(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// System analytics for overall interview performance tracking
export const systemAnalytics = pgTable("system_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  dateRange: text("date_range").notNull(), // "daily", "weekly", "monthly"
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  
  // Overall statistics
  totalCandidates: integer("total_candidates").default(0),
  completedInterviews: integer("completed_interviews").default(0),
  averageScore: real("average_score"),
  averageCompletionTime: real("average_completion_time"), // in seconds
  
  // Performance distribution
  scoreDistribution: json("score_distribution").$type<{
    ranges: {
      "0-25": number;
      "26-50": number;
      "51-75": number;
      "76-90": number;
      "91-100": number;
    };
  }>(),
  
  // Question performance analytics
  questionAnalytics: json("question_analytics").$type<Record<string, {
    averageScore: number;
    averageTime: number;
    timesUsed: number;
    skipRate: number;
  }>>(),
  
  // Category performance
  categoryAnalytics: json("category_analytics").$type<Record<QuestionCategory, {
    averageScore: number;
    candidateCount: number;
  }>>(),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Enhanced Zod schemas with proper enum validation
export const insertCandidateSchema = createInsertSchema(candidates).omit({
  id: true,
  createdAt: true,
  completedAt: true,
  lastActiveAt: true,
}).extend({
  name: z.string().min(1, "Name cannot be empty").trim(),
  email: z.string().email("Invalid email format").min(1, "Email cannot be empty").trim(),
  status: z.enum(["not_started", "collecting_info", "in_progress", "completed", "paused"]).default("not_started"),
  skills: z.array(z.string()).optional(),
  experience: z.array(z.object({
    company: z.string(),
    position: z.string(),
    duration: z.string(),
    description: z.string(),
  })).optional(),
  education: z.array(z.object({
    institution: z.string(),
    degree: z.string(),
    field: z.string(),
    year: z.string(),
  })).optional(),
  resumeMetadata: z.object({
    totalYearsExperience: z.number().optional(),
    keyTechnologies: z.array(z.string()).optional(),
    seniority: z.enum(["junior", "mid", "senior", "lead"]).optional(),
    extractionConfidence: z.number().min(0).max(1).optional(),
  }).optional(),
  strengths: z.array(z.string()).optional(),
  weaknesses: z.array(z.string()).optional(),
});

export const insertInterviewSessionSchema = createInsertSchema(interviewSessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  sessionStartedAt: true,
}).extend({
  candidateId: z.string().min(1, "Candidate ID is required"),
  status: z.enum(["active", "paused", "completed", "expired"]).default("active"),
  totalQuestions: z.number().min(1, "Must have at least 1 question"),
  questionCategories: z.array(z.enum(["javascript", "typescript", "react", "node", "algorithms", "system_design", "general"])).optional(),
  difficultyDistribution: z.object({
    easy: z.number().min(0),
    medium: z.number().min(0),
    hard: z.number().min(0),
  }).optional(),
  sessionData: z.object({
    currentQuestion: z.object({
      id: z.string(),
      startedAt: z.string(),
      timeLimit: z.number(),
    }).optional(),
    completedQuestions: z.array(z.string()),
    pauseReason: z.string().optional(),
  }).optional(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  timestamp: true,
}).extend({
  sender: z.enum(["bot", "user"]),
  content: z.string().min(1, "Message content cannot be empty"),
  messageType: z.enum(["chat", "question", "system", "feedback"]).default("chat"),
  metadata: z.object({
    questionId: z.string().optional(),
    isSystemMessage: z.boolean().optional(),
    containsCode: z.boolean().optional(),
    sentiment: z.enum(["positive", "neutral", "negative"]).optional(),
  }).optional(),
});

export const insertQuestionBankSchema = createInsertSchema(questionBank).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  timesUsed: true,
  averageScore: true,
}).extend({
  text: z.string().min(10, "Question must be at least 10 characters"),
  category: z.enum(["javascript", "typescript", "react", "node", "algorithms", "system_design", "general"]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  timeLimit: z.number().min(30).max(600, "Time limit must be between 30 seconds and 10 minutes"),
  maxScore: z.number().min(1).max(100, "Score must be between 1 and 100"),
  keywords: z.array(z.string()).optional(),
  topics: z.array(z.string()).optional(),
  evaluationCriteria: z.object({
    keyPoints: z.array(z.string()),
    scoringRubric: z.object({
      excellent: z.string(),
      good: z.string(),
      fair: z.string(),
      poor: z.string(),
    }),
  }).optional(),
});

export const insertInterviewAnswerSchema = createInsertSchema(interviewAnswers).omit({
  id: true,
  startedAt: true,
  answeredAt: true,
}).extend({
  questionIndex: z.number().min(0, "Question index must be non-negative"),
  question: z.string().min(1, "Question text is required"),
  answer: z.string().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  category: z.enum(["javascript", "typescript", "react", "node", "algorithms", "system_design", "general"]),
  timeLimit: z.number().min(1, "Time limit must be positive"),
  maxScore: z.number().min(1, "Max score must be positive"),
  timeUsed: z.number().min(0).optional(),
  score: z.number().min(0).optional(),
  aiEvaluation: z.object({
    strengths: z.array(z.string()),
    weaknesses: z.array(z.string()),
    suggestions: z.array(z.string()),
    confidenceScore: z.number().min(0).max(1),
    detailedFeedback: z.string(),
  }).optional(),
  answerMetadata: z.object({
    wordCount: z.number().min(0),
    codeBlocks: z.number().min(0),
    keywordsFound: z.array(z.string()),
    completeness: z.number().min(0).max(1),
    clarity: z.number().min(0).max(1),
  }).optional(),
});

export const insertCandidateAnalyticsSchema = createInsertSchema(candidateAnalytics).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSystemAnalyticsSchema = createInsertSchema(systemAnalytics).omit({
  id: true,
  createdAt: true,
}).extend({
  dateRange: z.enum(["daily", "weekly", "monthly"]),
  periodStart: z.date(),
  periodEnd: z.date(),
  totalCandidates: z.number().min(0).default(0),
  completedInterviews: z.number().min(0).default(0),
  scoreDistribution: z.object({
    ranges: z.object({
      "0-25": z.number().min(0),
      "26-50": z.number().min(0),
      "51-75": z.number().min(0),
      "76-90": z.number().min(0),
      "91-100": z.number().min(0),
    }),
  }).optional(),
  questionAnalytics: z.record(z.object({
    averageScore: z.number().min(0),
    averageTime: z.number().min(0),
    timesUsed: z.number().min(0),
    skipRate: z.number().min(0).max(1),
  })).optional(),
  categoryAnalytics: z.record(z.object({
    averageScore: z.number().min(0),
    candidateCount: z.number().min(0),
  })).optional(),
});

// TypeScript types for all tables
export type Candidate = typeof candidates.$inferSelect;
export type InsertCandidate = z.infer<typeof insertCandidateSchema>;

export type InterviewSession = typeof interviewSessions.$inferSelect;
export type InsertInterviewSession = z.infer<typeof insertInterviewSessionSchema>;

export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;

export type QuestionBankItem = typeof questionBank.$inferSelect;
export type InsertQuestionBankItem = z.infer<typeof insertQuestionBankSchema>;

export type InterviewAnswer = typeof interviewAnswers.$inferSelect;
export type InsertInterviewAnswer = z.infer<typeof insertInterviewAnswerSchema>;

export type CandidateAnalytics = typeof candidateAnalytics.$inferSelect;
export type InsertCandidateAnalytics = z.infer<typeof insertCandidateAnalyticsSchema>;

export type SystemAnalytics = typeof systemAnalytics.$inferSelect;
export type InsertSystemAnalytics = z.infer<typeof insertSystemAnalyticsSchema>;

// Enhanced frontend types with better structure
export interface Question {
  id: string;
  text: string;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  timeLimit: number; // in seconds
  maxScore: number;
  keywords?: string[];
  topics?: string[];
}

export interface Timer {
  timeRemaining: number;
  isActive: boolean;
  isPaused: boolean;
  questionIndex: number;
  totalTimeAllocated: number;
  timeUsedSoFar: number;
}

export interface CandidateSession {
  candidate: Candidate;
  session: InterviewSession;
  messages: ChatMessage[];
  answers: InterviewAnswer[];
  analytics?: CandidateAnalytics;
  currentQuestion?: Question;
  timer?: Timer;
  resumeData?: {
    skills: string[];
    experience: any[];
    education: any[];
  };
}

// Specialized validation schemas for specific use cases
// Note: Main validation is now integrated into insert schemas above

// Validation for answer submission (frontend use)
export const answerSubmissionSchema = z.object({
  content: z.string().min(1, "Answer cannot be empty"),
  timeUsed: z.number().min(0, "Time used must be non-negative"),
  isSkipped: z.boolean().default(false),
}).refine(data => {
  // Either content or isSkipped must be true, but not both
  return (data.content.trim().length > 0 && !data.isSkipped) || 
         (data.content.trim().length === 0 && data.isSkipped);
}, {
  message: "Answer must have content or be marked as skipped, not both",
});

// Resume parsing validation schema
export const resumeParsingSchema = z.object({
  rawText: z.string().min(1, "Resume text cannot be empty"),
  skills: z.array(z.string()).default([]),
  experience: z.array(z.object({
    company: z.string().min(1, "Company name required"),
    position: z.string().min(1, "Position title required"),
    duration: z.string().min(1, "Duration required"),
    description: z.string().min(1, "Job description required"),
  })).default([]),
  education: z.array(z.object({
    institution: z.string().min(1, "Institution name required"),
    degree: z.string().min(1, "Degree required"),
    field: z.string().min(1, "Field of study required"),
    year: z.string().min(1, "Year required"),
  })).default([]),
});

// Mock data interfaces for development (simplified)
export interface MockCandidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  finalScore?: number;
  summary?: string;
  status: InterviewStatus;
  completedAt?: Date;
}

export interface MockMessage {
  id: string;
  sender: MessageSender;
  content: string;
  timestamp: Date;
}

// Performance calculation utilities
export const calculatePercentileRank = (score: number, allScores: number[]): number => {
  if (allScores.length === 0) return 0;
  // Create a copy to avoid mutating the input array
  const sortedScores = [...allScores].sort((a, b) => a - b);
  const rank = sortedScores.filter(s => s < score).length;
  return (rank / allScores.length) * 100;
};

export const calculateTimeEfficiency = (timeUsed: number, timeAllocated: number): number => {
  if (timeAllocated === 0) return 0;
  return Math.min(timeUsed / timeAllocated, 1);
};

// API endpoint validation schemas
export const startInterviewSchema = z.object({
  candidateId: z.string().min(1, "Candidate ID is required"),
  categories: z.array(z.enum(["javascript", "typescript", "react", "node", "algorithms", "system_design", "general"])).optional().default(["javascript", "algorithms"]),
  difficultyDistribution: z.object({
    easy: z.number().min(0).default(2),
    medium: z.number().min(0).default(2),
    hard: z.number().min(0).default(2),
  }).optional().default({ easy: 2, medium: 2, hard: 2 }),
  totalQuestions: z.number().min(3).max(15).optional().default(6),
});

export const submitAnswerSchema = z.object({
  sessionId: z.string().min(1, "Session ID is required"),
  questionIndex: z.number().min(0, "Question index must be non-negative"),
  answer: z.string().optional(),
  timeUsed: z.number().min(0, "Time used must be non-negative"),
  isSkipped: z.boolean().default(false),
}).refine(data => {
  return (data.answer && data.answer.trim().length > 0 && !data.isSkipped) || 
         (!data.answer || data.answer.trim().length === 0) && data.isSkipped;
}, {
  message: "Answer must have content or be marked as skipped",
});

export const chatMessageSchema = z.object({
  sessionId: z.string().min(1, "Session ID is required"),
  message: z.string().min(1, "Message cannot be empty"),
  metadata: z.object({
    containsCode: z.boolean().optional(),
    questionContext: z.string().optional(),
  }).optional(),
});

export const candidatesQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  status: z.enum(["not_started", "collecting_info", "in_progress", "completed", "paused"]).optional(),
  sortBy: z.enum(["name", "email", "finalScore", "createdAt", "lastActiveAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  search: z.string().optional(),
});

export const dashboardStatsSchema = z.object({
  dateRange: z.enum(["daily", "weekly", "monthly"]).default("monthly"),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

// Response type definitions for consistent API responses
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface InterviewSessionResponse {
  session: InterviewSession;
  candidate: Candidate;
  currentQuestion?: QuestionBankItem;
  progress: {
    questionsCompleted: number;
    totalQuestions: number;
    timeSpent: number;
    isComplete: boolean;
  };
  nextQuestion?: QuestionBankItem;
}

export interface ChatResponse {
  message: ChatMessage;
  sessionUpdated?: boolean;
  nextAction?: "continue" | "next_question" | "complete";
}

export interface DashboardStats {
  overview: {
    totalCandidates: number;
    completedInterviews: number;
    activeInterviews: number;
    averageScore: number;
    averageCompletionTime: number;
  };
  scoreDistribution: {
    "0-25": number;
    "26-50": number;
    "51-75": number;
    "76-90": number;
    "91-100": number;
  };
  categoryPerformance: Record<QuestionCategory, {
    averageScore: number;
    totalAttempts: number;
  }>;
  recentActivity: {
    completedToday: number;
    startedToday: number;
    trend: "up" | "down" | "stable";
  };
}

// Removed legacy user schema - auth system was unused and had security vulnerabilities
