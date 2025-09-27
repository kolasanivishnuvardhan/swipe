import { Request, Response, NextFunction } from 'express';

// Rate limiting storage (in production, use Redis or similar)
interface RateLimit {
  count: number;
  resetTime: number;
}

class RateLimiter {
  private limits: Map<string, RateLimit> = new Map();
  private readonly windowMs: number;
  private readonly maxRequests: number;

  constructor(windowMs: number = 60000, maxRequests: number = 100) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
    
    // Clean up expired entries every 5 minutes
    setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, limit] of this.limits.entries()) {
      if (now > limit.resetTime) {
        this.limits.delete(key);
      }
    }
  }

  private getKey(req: Request): string {
    // Use IP address and API key if available for more granular rate limiting
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const apiKey = req.headers['x-api-key'] as string || 'anonymous';
    return `${ip}:${apiKey}`;
  }

  isAllowed(req: Request): { allowed: boolean; resetTime?: number; remaining?: number } {
    const key = this.getKey(req);
    const now = Date.now();
    const limit = this.limits.get(key);

    if (!limit || now > limit.resetTime) {
      // Create new window
      this.limits.set(key, {
        count: 1,
        resetTime: now + this.windowMs
      });
      return { 
        allowed: true, 
        resetTime: now + this.windowMs,
        remaining: this.maxRequests - 1
      };
    }

    if (limit.count >= this.maxRequests) {
      return { 
        allowed: false, 
        resetTime: limit.resetTime,
        remaining: 0
      };
    }

    limit.count++;
    return { 
      allowed: true, 
      resetTime: limit.resetTime,
      remaining: this.maxRequests - limit.count
    };
  }
}

// Create different rate limiters for different endpoint types
const generalRateLimiter = new RateLimiter(60000, 100); // 100 requests per minute
const aiRateLimiter = new RateLimiter(60000, 20); // 20 AI requests per minute
const uploadRateLimiter = new RateLimiter(60000, 10); // 10 uploads per minute
const sensitiveRateLimiter = new RateLimiter(60000, 50); // 50 requests per minute for sensitive endpoints

/**
 * General rate limiting middleware
 */
export function rateLimitMiddleware(limiter: RateLimiter = generalRateLimiter) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = limiter.isAllowed(req);
    
    // Add rate limit headers
    res.setHeader('X-RateLimit-Limit', limiter['maxRequests']);
    res.setHeader('X-RateLimit-Remaining', result.remaining || 0);
    if (result.resetTime) {
      res.setHeader('X-RateLimit-Reset', Math.ceil(result.resetTime / 1000));
    }

    if (!result.allowed) {
      return res.status(429).json({
        error: 'Too Many Requests',
        message: 'Rate limit exceeded. Please try again later.',
        retryAfter: result.resetTime ? Math.ceil((result.resetTime - Date.now()) / 1000) : 60
      });
    }

    next();
  };
}

/**
 * AI endpoint specific rate limiting
 */
export const aiRateLimit = rateLimitMiddleware(aiRateLimiter);

/**
 * Upload endpoint specific rate limiting
 */
export const uploadRateLimit = rateLimitMiddleware(uploadRateLimiter);

/**
 * Sensitive endpoint rate limiting
 */
export const sensitiveRateLimit = rateLimitMiddleware(sensitiveRateLimiter);

/**
 * API Key authentication middleware
 * In production, store API keys in a secure database with hashing
 */
export function apiKeyAuth(req: Request, res: Response, next: NextFunction) {
  const apiKey = req.headers['x-api-key'] as string;
  
  // Allow requests without API key to pass through (for backward compatibility)
  // but log them for monitoring
  if (!apiKey) {
    console.warn(`Unauthenticated request to ${req.path} from ${req.ip}`);
    // For now, we'll allow it but in production you might want to block
    return next();
  }

  // Simple API key validation
  // In production, use proper key management with hashing and expiration
  const validApiKeys = [
    process.env.ADMIN_API_KEY,
    process.env.CLIENT_API_KEY,
    'demo-key-12345' // Demo key for testing
  ].filter(Boolean);

  if (!validApiKeys.includes(apiKey)) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid API key provided'
    });
  }

  // Add API key info to request for further processing
  req.apiKey = apiKey;
  next();
}

/**
 * Enhanced authentication for sensitive endpoints
 */
export function sensitiveEndpointAuth(req: Request, res: Response, next: NextFunction) {
  const apiKey = req.headers['x-api-key'] as string;
  
  if (!apiKey) {
    return res.status(401).json({
      error: 'Authentication Required',
      message: 'API key required for this endpoint'
    });
  }

  // Check for admin-level API key for sensitive operations
  const adminApiKeys = [
    process.env.ADMIN_API_KEY,
    'admin-demo-key-67890' // Demo admin key for testing
  ].filter(Boolean);

  if (!adminApiKeys.includes(apiKey)) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Admin access required for this endpoint'
    });
  }

  req.apiKey = apiKey;
  next();
}

/**
 * Request timeout middleware to prevent hanging requests
 */
export function requestTimeout(timeoutMs: number = 30000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const timeout = setTimeout(() => {
      if (!res.headersSent) {
        res.status(408).json({
          error: 'Request Timeout',
          message: 'Request took too long to process'
        });
      }
    }, timeoutMs);

    // Clear timeout when response is finished
    res.on('finish', () => clearTimeout(timeout));
    res.on('close', () => clearTimeout(timeout));

    next();
  };
}

/**
 * Security headers middleware
 */
export function securityHeaders(req: Request, res: Response, next: NextFunction) {
  // Basic security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Remove server information
  res.removeHeader('X-Powered-By');
  
  next();
}

/**
 * Request logging middleware for security monitoring
 */
export function securityLogger(req: Request, res: Response, next: NextFunction) {
  const startTime = Date.now();
  
  // Log request details
  const logData = {
    timestamp: new Date().toISOString(),
    method: req.method,
    path: req.path,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.headers['user-agent'],
    apiKey: req.headers['x-api-key'] ? '[REDACTED]' : 'none',
    contentLength: req.headers['content-length']
  };

  // Log on response finish
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const responseLog = {
      ...logData,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      contentLength: res.get('content-length')
    };
    
    // Log suspicious activity
    if (res.statusCode >= 400) {
      console.warn('Security Alert:', responseLog);
    } else {
      console.log('Request:', responseLog);
    }
  });

  next();
}

// Type augmentation for Express Request
declare global {
  namespace Express {
    interface Request {
      apiKey?: string;
    }
  }
}