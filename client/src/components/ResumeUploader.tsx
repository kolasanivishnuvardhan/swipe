import { useState, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ResumeData {
  name?: string;
  email?: string;
  phone?: string;
  fullText: string;
}

interface ResumeUploaderProps {
  onUploadComplete: (data: ResumeData) => void;
  onError: (error: string) => void;
}

export default function ResumeUploader({ onUploadComplete, onError }: ResumeUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [extractedData, setExtractedData] = useState<ResumeData | null>(null);

  // Mock resume parsing function - in real implementation, this would call the backend
  const parseResumeText = (text: string): ResumeData => {
    // Basic regex patterns for extracting information
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const phoneRegex = /(?:\+?1[-.]?)?\(?([0-9]{3})\)?[-.]?([0-9]{3})[-.]?([0-9]{4})/g;
    const nameRegex = /^([A-Z][a-z]+\s+[A-Z][a-z]+)/m;
    
    const emails = text.match(emailRegex);
    const phones = text.match(phoneRegex);
    const nameMatch = text.match(nameRegex);
    
    return {
      name: nameMatch?.[0] || undefined,
      email: emails?.[0] || undefined,
      phone: phones?.[0] || undefined,
      fullText: text
    };
  };

  const handleFileUpload = useCallback(async (file: File) => {
    if (!file.type.includes('pdf') && !file.type.includes('docx') && !file.type.includes('document')) {
      onError('Please upload a PDF or DOCX file.');
      return;
    }

    setIsUploading(true);
    setUploadSuccess(false);
    
    try {
      // Mock file reading - in real implementation, this would be sent to backend
      const text = await file.text().catch(() => {
        // Simulate extracted text for demo purposes
        return `John Doe\nSoftware Engineer\nEmail: john.doe@example.com\nPhone: (555) 123-4567\n\nExperience:\n- Frontend Developer at TechCorp (2020-2023)\n- React, TypeScript, Node.js\n- Led development of user-facing features\n\nEducation:\n- BS Computer Science, State University (2016-2020)`;
      });
      
      const parsedData = parseResumeText(text);
      setExtractedData(parsedData);
      setUploadSuccess(true);
      onUploadComplete(parsedData);
    } catch (error) {
      onError('Failed to parse resume. Please try again.');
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
                accept=".pdf,.docx,.doc"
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
        <Card className="p-4" data-testid="extracted-data">
          <h4 className="font-semibold mb-3 flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-chart-1" />
            Extracted Information
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Name:</span>
              <p className="font-medium" data-testid="extracted-name">
                {extractedData.name || 'Not found'}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Email:</span>
              <p className="font-medium" data-testid="extracted-email">
                {extractedData.email || 'Not found'}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Phone:</span>
              <p className="font-medium" data-testid="extracted-phone">
                {extractedData.phone || 'Not found'}
              </p>
            </div>
          </div>
          {(!extractedData.name || !extractedData.email || !extractedData.phone) && (
            <Alert className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Some information couldn't be extracted. Don't worry - our chatbot will help collect the missing details.
              </AlertDescription>
            </Alert>
          )}
        </Card>
      )}
    </div>
  );
}