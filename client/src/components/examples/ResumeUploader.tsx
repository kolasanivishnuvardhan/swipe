import ResumeUploader from '../ResumeUploader';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function ResumeUploaderExample() {
  const [uploadedData, setUploadedData] = useState(null);
  const { toast } = useToast();
  
  const handleUploadComplete = (data: any) => {
    console.log('Resume data extracted:', data);
    setUploadedData(data);
    toast({
      title: 'Resume Uploaded',
      description: 'Your resume has been successfully processed.',
    });
  };
  
  const handleError = (error: string) => {
    console.error('Upload error:', error);
    toast({
      title: 'Upload Failed',
      description: error,
      variant: 'destructive',
    });
  };
  
  return (
    <div className="p-6 max-w-2xl">
      <h3 className="text-lg font-semibold mb-4">Resume Upload System</h3>
      <ResumeUploader 
        onUploadComplete={handleUploadComplete}
        onError={handleError}
      />
      {uploadedData && (
        <div className="mt-4 p-4 bg-muted rounded-lg">
          <h4 className="font-medium">Demo: Uploaded Data</h4>
          <pre className="text-sm mt-2">{JSON.stringify(uploadedData, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}