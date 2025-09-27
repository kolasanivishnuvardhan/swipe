import { useState, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CandidateResumeData {
  id: string;
  name: string;
  email: string;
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
  status: string;
}

interface ExtractedData {
  name?: string;
  email?: string;
  phone?: string;
  skills: string[];
  experience: any[];
  education: any[];
  metadata: any;
}

interface ResumeUploaderProps {
  onUploadComplete: (candidate: CandidateResumeData, extractedData: ExtractedData) => void;
  onError: (error: string) => void;
}

export default function ResumeUploader({ onUploadComplete, onError }: ResumeUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [candidateData, setCandidateData] = useState<CandidateResumeData | null>(null);

  const handleFileUpload = useCallback(async (file: File) => {
    // Validate file type
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type) && !file.name.toLowerCase().endsWith('.pdf') && !file.name.toLowerCase().endsWith('.docx')) {
      onError('Please upload a PDF or DOCX file.');
      return;
    }

    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      onError('File size must be under 10MB.');
      return;
    }

    setIsUploading(true);
    setUploadSuccess(false);
    setExtractedData(null);
    setCandidateData(null);
    
    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('resume', file);

      // Send file to backend for parsing
      const response = await fetch('/api/upload-resume', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Upload failed with status ${response.status}`);
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message || 'Failed to parse resume');
      }

      // Update state with parsed data
      const { candidate, extractedData: apiExtractedData } = result;
      
      setExtractedData(apiExtractedData);
      setCandidateData(candidate);
      setUploadSuccess(true);
      
      // Call completion callback with both candidate and extracted data
      onUploadComplete(candidate, apiExtractedData);

    } catch (error) {
      console.error('Resume upload error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to process resume. Please try again.';
      onError(errorMessage);
    } finally {
      setIsUploading(false);
    }
  }, [onUploadComplete, onError]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files[0]) {
      handleFileUpload(files[0]);
    }
  }, [handleFileUpload]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  return (
    <div className="space-y-4" data-testid="resume-uploader">
      <Card 
        className={cn(
          "border-2 border-dashed p-8 text-center transition-colors",
          dragActive ? "border-primary bg-primary/5" : "border-border",
          uploadSuccess ? "border-chart-1 bg-chart-1/5" : ""
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center gap-4">
          {uploadSuccess ? (
            <CheckCircle className="h-12 w-12 text-chart-1" />
          ) : (
            <Upload className="h-12 w-12 text-muted-foreground" />
          )}
          
          <div>
            <h3 className="text-lg font-semibold mb-2">
              {uploadSuccess ? 'Resume Uploaded Successfully!' : 'Upload Your Resume'}
            </h3>
            <p className="text-muted-foreground mb-4">
              {uploadSuccess 
                ? 'We\'ve extracted your information from the resume.'
                : 'Drag and drop your PDF or DOCX file here, or click to browse'
              }
            </p>
          </div>
          
          {!uploadSuccess && (
            <>
              <input
                type="file"
                accept=".pdf,.docx"
                onChange={handleFileSelect}
                className="hidden"
                id="resume-upload"
                data-testid="file-input"
              />
              <label htmlFor="resume-upload">
                <Button 
                  variant="outline" 
                  disabled={isUploading}
                  className="cursor-pointer"
                  data-testid="upload-button"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  {isUploading ? 'Processing...' : 'Choose File'}
                </Button>
              </label>
            </>
          )}
        </div>
      </Card>

      {extractedData && (
        <Card className="p-6" data-testid="extracted-data">
          <h4 className="font-semibold mb-4 flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-chart-1" />
            Extracted Information
          </h4>
          
          {/* Basic Information */}
          <div className="space-y-6">
            <div>
              <h5 className="font-medium text-sm text-muted-foreground mb-2">BASIC INFORMATION</h5>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <span className="text-muted-foreground text-xs">Name:</span>
                  <p className="font-medium" data-testid="extracted-name">
                    {extractedData.name || 'Not found'}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground text-xs">Email:</span>
                  <p className="font-medium" data-testid="extracted-email">
                    {extractedData.email || 'Not found'}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground text-xs">Phone:</span>
                  <p className="font-medium" data-testid="extracted-phone">
                    {extractedData.phone || 'Not found'}
                  </p>
                </div>
              </div>
            </div>

            {/* Skills */}
            {extractedData.skills && extractedData.skills.length > 0 && (
              <div>
                <h5 className="font-medium text-sm text-muted-foreground mb-2">SKILLS</h5>
                <div className="flex flex-wrap gap-2" data-testid="extracted-skills">
                  {extractedData.skills.slice(0, 10).map((skill, index) => (
                    <span 
                      key={index}
                      className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-md"
                    >
                      {skill}
                    </span>
                  ))}
                  {extractedData.skills.length > 10 && (
                    <span className="px-2 py-1 bg-muted text-muted-foreground text-xs rounded-md">
                      +{extractedData.skills.length - 10} more
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Experience */}
            {extractedData.experience && extractedData.experience.length > 0 && (
              <div>
                <h5 className="font-medium text-sm text-muted-foreground mb-2">EXPERIENCE</h5>
                <div className="space-y-3" data-testid="extracted-experience">
                  {extractedData.experience.slice(0, 3).map((exp, index) => (
                    <div key={index} className="border-l-2 border-primary/20 pl-3">
                      <p className="font-medium text-sm">{exp.position}</p>
                      <p className="text-xs text-muted-foreground">{exp.company} • {exp.duration}</p>
                      {exp.description && (
                        <p className="text-xs mt-1 text-muted-foreground line-clamp-2">
                          {exp.description}
                        </p>
                      )}
                    </div>
                  ))}
                  {extractedData.experience.length > 3 && (
                    <p className="text-xs text-muted-foreground">
                      +{extractedData.experience.length - 3} more positions
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Education */}
            {extractedData.education && extractedData.education.length > 0 && (
              <div>
                <h5 className="font-medium text-sm text-muted-foreground mb-2">EDUCATION</h5>
                <div className="space-y-2" data-testid="extracted-education">
                  {extractedData.education.slice(0, 2).map((edu, index) => (
                    <div key={index} className="border-l-2 border-chart-1/20 pl-3">
                      <p className="font-medium text-sm">{edu.degree}</p>
                      <p className="text-xs text-muted-foreground">{edu.institution}</p>
                      <p className="text-xs text-muted-foreground">{edu.field} • {edu.year}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Metadata */}
            {extractedData.metadata && (
              <div>
                <h5 className="font-medium text-sm text-muted-foreground mb-2">SUMMARY</h5>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                  {extractedData.metadata.totalYearsExperience && (
                    <div>
                      <span className="text-muted-foreground">Experience:</span>
                      <p className="font-medium">{extractedData.metadata.totalYearsExperience} years</p>
                    </div>
                  )}
                  {extractedData.metadata.seniority && (
                    <div>
                      <span className="text-muted-foreground">Level:</span>
                      <p className="font-medium capitalize">{extractedData.metadata.seniority}</p>
                    </div>
                  )}
                  {extractedData.metadata.extractionConfidence && (
                    <div>
                      <span className="text-muted-foreground">Confidence:</span>
                      <p className="font-medium">{Math.round(extractedData.metadata.extractionConfidence * 100)}%</p>
                    </div>
                  )}
                  <div>
                    <span className="text-muted-foreground">Status:</span>
                    <p className="font-medium text-chart-1">Ready for Interview</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {(!extractedData.name || !extractedData.email) && (
            <Alert className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Some basic information couldn't be extracted. Don't worry - our chatbot will help collect the missing details during the interview setup.
              </AlertDescription>
            </Alert>
          )}
        </Card>
      )}
    </div>
  );
}