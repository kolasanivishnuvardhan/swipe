import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { resumeParser } from "./resumeParser";
import multer from "multer";
import { insertCandidateSchema } from "@shared/schema";
import { z } from "zod";

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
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

export async function registerRoutes(app: Express): Promise<Server> {
  // Resume upload and parsing endpoint
  app.post('/api/upload-resume', upload.single('resume'), async (req, res) => {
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
      console.error('Resume upload error:', error);
      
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

  // Get candidate by ID endpoint
  app.get('/api/candidates/:id', async (req, res) => {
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
      console.error('Get candidate error:', error);
      res.status(500).json({
        error: 'Failed to retrieve candidate',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Update candidate endpoint
  app.patch('/api/candidates/:id', async (req, res) => {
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
      console.error('Update candidate error:', error);
      res.status(500).json({
        error: 'Failed to update candidate',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ 
      status: 'healthy', 
      timestamp: new Date().toISOString(),
      message: 'Resume parsing service is running'
    });
  });

  const httpServer = createServer(app);

  return httpServer;
}
