import * as fs from 'fs';

// Dynamic import to avoid pdf-parse initialization issues
let pdfParse: any = null;

async function loadPdfParse() {
  if (!pdfParse) {
    // @ts-ignore - pdf-parse doesn't have proper TypeScript declarations
    pdfParse = (await import('pdf-parse')).default;
  }
  return pdfParse;
}

interface ParsedResumeData {
  name?: string;
  email?: string;
  phone?: string;
  skills: string[];
  experience: {
    company: string;
    position: string;
    duration: string;
    description: string;
  }[];
  education: {
    institution: string;
    degree: string;
    field: string;
    year: string;
  }[];
  resumeMetadata: {
    totalYearsExperience?: number;
    keyTechnologies?: string[];
    seniority?: "junior" | "mid" | "senior" | "lead";
    extractionConfidence?: number;
  };
  fullText: string;
}

export class ResumeParserService {
  
  /**
   * Parse PDF file to extract text content
   */
  private async parsePDF(buffer: Buffer): Promise<string> {
    try {
      const pdf = await loadPdfParse();
      const data = await pdf(buffer);
      return data.text;
    } catch (error) {
      throw new Error(`Failed to parse PDF: ${error}`);
    }
  }

  /**
   * Parse DOCX file to extract text content
   */
  private async parseDOCX(buffer: Buffer): Promise<string> {
    try {
      // Use mammoth for better DOCX parsing
      const mammoth = await import('mammoth');
      const result = await mammoth.extractRawText({ buffer });
      return result.value;
    } catch (error) {
      // Fallback: simple text extraction without file I/O
      try {
        // Basic text extraction fallback (no temp file needed)
        const text = buffer.toString('utf8');
        return text;
      } catch (fallbackError) {
        throw new Error(`Failed to parse DOCX: ${error}`);
      }
    }
  }

  /**
   * Extract basic contact information from text
   */
  private extractBasicInfo(text: string): { name?: string; email?: string; phone?: string } {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const phoneRegex = /(?:\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/g;
    
    // More sophisticated name extraction - look for patterns at the beginning
    const nameRegex = /^([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)/m;
    
    const emails = text.match(emailRegex);
    const phones = text.match(phoneRegex);
    const nameMatch = text.match(nameRegex);
    
    return {
      name: nameMatch?.[0]?.trim(),
      email: emails?.[0],
      phone: phones?.[0]
    };
  }

  /**
   * Extract skills from resume text using keyword matching
   */
  private extractSkills(text: string): string[] {
    const skillKeywords = [
      // Programming languages
      'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'php', 'ruby', 'go', 'rust', 'swift', 'kotlin',
      // Frontend technologies
      'react', 'vue', 'angular', 'html', 'css', 'sass', 'less', 'tailwind', 'bootstrap', 'jquery',
      // Backend technologies
      'node.js', 'express', 'django', 'flask', 'spring', 'laravel', 'rails', 'fastapi',
      // Databases
      'mysql', 'postgresql', 'mongodb', 'redis', 'elasticsearch', 'sqlite', 'oracle',
      // Cloud and DevOps
      'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'git', 'github', 'gitlab',
      // Other technologies
      'graphql', 'rest', 'api', 'microservices', 'webpack', 'babel', 'npm', 'yarn'
    ];
    
    const lowerText = text.toLowerCase();
    const foundSkills = skillKeywords.filter(skill => 
      lowerText.includes(skill.toLowerCase())
    );
    
    // Also look for skills sections
    const skillsSection = this.extractSection(text, ['skills', 'technical skills', 'technologies']);
    if (skillsSection) {
      const additionalSkills = skillsSection
        .split(/[,\n\|\-\•]/)
        .map(skill => skill.trim())
        .filter(skill => skill.length > 1 && skill.length < 25);
      
      foundSkills.push(...additionalSkills);
    }
    
    // Remove duplicates and return
    return Array.from(new Set(foundSkills));
  }

  /**
   * Extract work experience from resume text
   */
  private extractExperience(text: string): ParsedResumeData['experience'] {
    const experience: ParsedResumeData['experience'] = [];
    
    // Look for experience section
    const experienceSection = this.extractSection(text, [
      'experience', 'work experience', 'professional experience', 'employment'
    ]);
    
    if (!experienceSection) return experience;
    
    // Split by date patterns and company indicators
    const entries = experienceSection.split(/\n(?=\d{4}|\w+\s+\d{4}|[A-Z][a-zA-Z\s&]+(?:Inc|LLC|Corp|Company|Technologies))/);
    
    for (const entry of entries) {
      if (entry.trim().length < 20) continue;
      
      const lines = entry.split('\n').filter(line => line.trim());
      if (lines.length < 2) continue;
      
      // Try to extract company, position, and duration
      let company = '';
      let position = '';
      let duration = '';
      let description = '';
      
      // Look for patterns like "Software Engineer at Google (2020-2023)"
      const titleCompanyPattern = /(.+?)\s+at\s+(.+?)\s*\(([^)]+)\)/;
      const match = entry.match(titleCompanyPattern);
      
      if (match) {
        position = match[1].trim();
        company = match[2].trim();
        duration = match[3].trim();
      } else {
        // Fallback: first line usually contains position/company, look for dates
        const datePattern = /\d{4}[-\s]*(?:to|-)?\s*(?:\d{4}|present|current)/i;
        const dateMatch = entry.match(datePattern);
        
        if (dateMatch) {
          duration = dateMatch[0];
          const beforeDate = entry.substring(0, entry.indexOf(dateMatch[0])).trim();
          const parts = beforeDate.split('\n');
          
          if (parts.length >= 2) {
            position = parts[0].trim();
            company = parts[1].trim();
          } else {
            position = beforeDate;
          }
        }
      }
      
      // Extract description (everything after the header info)
      const descriptionLines = lines.slice(2).filter(line => 
        !line.match(/\d{4}/) && line.length > 10
      );
      description = descriptionLines.join(' ').substring(0, 200) + '...';
      
      if (company || position) {
        experience.push({
          company: company || 'Unknown Company',
          position: position || 'Unknown Position',
          duration: duration || 'Unknown Duration',
          description: description || 'No description available'
        });
      }
    }
    
    return experience;
  }

  /**
   * Extract education information from resume text
   */
  private extractEducation(text: string): ParsedResumeData['education'] {
    const education: ParsedResumeData['education'] = [];
    
    // Look for education section
    const educationSection = this.extractSection(text, [
      'education', 'academic background', 'qualifications'
    ]);
    
    if (!educationSection) return education;
    
    // Common degree patterns
    const degreePatterns = [
      /bachelor(?:'s)?\s+(?:of\s+)?(?:science|arts|engineering|computer science)/i,
      /master(?:'s)?\s+(?:of\s+)?(?:science|arts|engineering|computer science)/i,
      /phd|doctorate|doctoral/i,
      /b\.?s\.?|m\.?s\.?|m\.?a\.?|ph\.?d\.?/i
    ];
    
    const lines = educationSection.split('\n').filter(line => line.trim());
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      // Check if this line contains degree information
      const containsDegree = degreePatterns.some(pattern => pattern.test(line));
      
      if (containsDegree) {
        let degree = '';
        let institution = '';
        let field = '';
        let year = '';
        
        // Extract year
        const yearMatch = line.match(/\b(19|20)\d{2}\b/);
        if (yearMatch) {
          year = yearMatch[0];
        }
        
        // Try to parse degree and field
        for (const pattern of degreePatterns) {
          const match = line.match(pattern);
          if (match) {
            degree = match[0];
            break;
          }
        }
        
        // Look for institution in this line or adjacent lines
        const institutionPatterns = [
          /university/i,
          /college/i,
          /institute/i,
          /school/i
        ];
        
        if (institutionPatterns.some(pattern => pattern.test(line))) {
          institution = line;
        } else if (i + 1 < lines.length && institutionPatterns.some(pattern => pattern.test(lines[i + 1]))) {
          institution = lines[i + 1];
        }
        
        // Extract field of study
        const fieldIndicators = ['in', 'of', 'major', 'concentration'];
        for (const indicator of fieldIndicators) {
          const regex = new RegExp(`${indicator}\\s+([^\\n,]+)`, 'i');
          const fieldMatch = line.match(regex);
          if (fieldMatch) {
            field = fieldMatch[1].trim();
            break;
          }
        }
        
        education.push({
          institution: institution || 'Unknown Institution',
          degree: degree || 'Unknown Degree',
          field: field || 'Unknown Field',
          year: year || 'Unknown Year'
        });
      }
    }
    
    return education;
  }

  /**
   * Extract a specific section from the resume text
   */
  private extractSection(text: string, sectionHeaders: string[]): string | null {
    const lines = text.split('\n');
    let sectionStart = -1;
    let sectionEnd = lines.length;
    
    // Find section start
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].toLowerCase().trim();
      if (sectionHeaders.some(header => line.includes(header))) {
        sectionStart = i;
        break;
      }
    }
    
    if (sectionStart === -1) return null;
    
    // Find section end (next major section or end of document)
    const majorSections = ['experience', 'education', 'skills', 'projects', 'certifications'];
    for (let i = sectionStart + 1; i < lines.length; i++) {
      const line = lines[i].toLowerCase().trim();
      if (majorSections.some(section => line === section || line.startsWith(section))) {
        sectionEnd = i;
        break;
      }
    }
    
    return lines.slice(sectionStart + 1, sectionEnd).join('\n');
  }

  /**
   * Calculate metadata about the resume
   */
  private calculateMetadata(experience: ParsedResumeData['experience'], skills: string[]): ParsedResumeData['resumeMetadata'] {
    // Calculate years of experience
    let totalYears = 0;
    for (const exp of experience) {
      const yearMatch = exp.duration.match(/(\d+)\s*(?:year|yr)/i);
      if (yearMatch) {
        totalYears += parseInt(yearMatch[1]);
      } else {
        // Try to parse date ranges
        const dateRangeMatch = exp.duration.match(/(\d{4})\s*[-–]\s*(\d{4}|present|current)/i);
        if (dateRangeMatch) {
          const startYear = parseInt(dateRangeMatch[1]);
          const endYear = dateRangeMatch[2].toLowerCase() === 'present' || dateRangeMatch[2].toLowerCase() === 'current' 
            ? new Date().getFullYear() 
            : parseInt(dateRangeMatch[2]);
          totalYears += endYear - startYear;
        }
      }
    }
    
    // Determine seniority based on years of experience
    let seniority: "junior" | "mid" | "senior" | "lead";
    if (totalYears < 2) {
      seniority = "junior";
    } else if (totalYears < 5) {
      seniority = "mid";
    } else if (totalYears < 10) {
      seniority = "senior";
    } else {
      seniority = "lead";
    }
    
    // Extract key technologies (top skills)
    const keyTechnologies = skills.slice(0, 10);
    
    // Calculate extraction confidence based on how much data we found
    const hasBasicInfo = experience.length > 0 || skills.length > 0;
    const extractionConfidence = hasBasicInfo ? 0.8 : 0.4;
    
    return {
      totalYearsExperience: totalYears > 0 ? totalYears : undefined,
      keyTechnologies,
      seniority,
      extractionConfidence
    };
  }

  /**
   * Main parsing method that handles both PDF and DOCX files
   */
  async parseResume(buffer: Buffer, filename: string): Promise<ParsedResumeData> {
    let text: string;
    
    // Determine file type and parse accordingly
    const fileExtension = filename.toLowerCase().split('.').pop();
    
    try {
      if (fileExtension === 'pdf') {
        text = await this.parsePDF(buffer);
      } else if (fileExtension === 'docx' || fileExtension === 'doc') {
        text = await this.parseDOCX(buffer);
      } else {
        throw new Error('Unsupported file format. Please upload PDF or DOCX files.');
      }
      
      // Extract structured data
      const basicInfo = this.extractBasicInfo(text);
      const skills = this.extractSkills(text);
      const experience = this.extractExperience(text);
      const education = this.extractEducation(text);
      const resumeMetadata = this.calculateMetadata(experience, skills);
      
      return {
        ...basicInfo,
        skills,
        experience,
        education,
        resumeMetadata,
        fullText: text
      };
      
    } catch (error) {
      throw new Error(`Resume parsing failed: ${error}`);
    }
  }
}

// Export singleton instance
export const resumeParser = new ResumeParserService();