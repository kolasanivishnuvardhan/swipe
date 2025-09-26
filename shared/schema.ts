import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Message types for chat
export type MessageSender = "bot" | "user";
export type QuestionDifficulty = "easy" | "medium" | "hard";
export type InterviewStatus = "not_started" | "collecting_info" | "in_progress" | "completed";

// Candidate table
export const candidates = pgTable("candidates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name"),
  email: text("email"),
  phone: text("phone"),
  resumeText: text("resume_text"),
  finalScore: integer("final_score"),
  summary: text("summary"),
  status: text("status").notNull().default("not_started"), // InterviewStatus
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Chat messages table
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  candidateId: varchar("candidate_id").references(() => candidates.id),
  sender: text("sender").notNull(), // MessageSender
  content: text("content").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

// Interview questions and answers
export const interviewAnswers = pgTable("interview_answers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  candidateId: varchar("candidate_id").references(() => candidates.id),
  questionIndex: integer("question_index").notNull(),
  question: text("question").notNull(),
  answer: text("answer"),
  difficulty: text("difficulty").notNull(), // QuestionDifficulty
  timeLimit: integer("time_limit").notNull(), // in seconds
  timeUsed: integer("time_used"), // in seconds
  score: integer("score"), // points earned
  maxScore: integer("max_score").notNull(),
});

// Zod schemas for validation
export const insertCandidateSchema = createInsertSchema(candidates).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  timestamp: true,
});

export const insertInterviewAnswerSchema = createInsertSchema(interviewAnswers).omit({
  id: true,
});

// TypeScript types
export type Candidate = typeof candidates.$inferSelect;
export type InsertCandidate = z.infer<typeof insertCandidateSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type InterviewAnswer = typeof interviewAnswers.$inferSelect;
export type InsertInterviewAnswer = z.infer<typeof insertInterviewAnswerSchema>;

// Frontend-only types (not stored in DB)
export interface Question {
  id: string;
  text: string;
  difficulty: QuestionDifficulty;
  timeLimit: number; // in seconds
  maxScore: number;
}

export interface Timer {
  timeRemaining: number;
  isActive: boolean;
  questionIndex: number;
}

export interface CandidateSession {
  candidate: Candidate;
  messages: ChatMessage[];
  answers: InterviewAnswer[];
  currentQuestion?: Question;
  timer?: Timer;
}

// Mock data interfaces for development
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

// Legacy user schema (keeping for compatibility)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
