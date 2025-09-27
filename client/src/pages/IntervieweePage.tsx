import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import ResumeUploader from '@/components/ResumeUploader';
import ChatBox from '@/components/ChatBox';
import WelcomeBackModal from '@/components/WelcomeBackModal';
import { User, Upload, MessageCircle, Trophy, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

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

interface Message {
  id: string;
  sender: 'bot' | 'user';
  content: string;
  timestamp: Date;
  isQuestion?: boolean;
  difficulty?: 'easy' | 'medium' | 'hard';
  timeLimit?: number;
}

type InterviewStep = 'upload' | 'info_collection' | 'interview' | 'completed';

export default function IntervieweePage() {
  const [currentStep, setCurrentStep] = useState<InterviewStep>('upload');
  const [candidateData, setCandidateData] = useState<CandidateResumeData | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isInterviewActive, setIsInterviewActive] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [showWelcomeBack, setShowWelcomeBack] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Mock questions for demonstration //todo: remove mock functionality
  const questions = [
    { text: 'What is the difference between let and var in JavaScript?', difficulty: 'easy' as const, timeLimit: 20, maxScore: 10 },
    { text: 'Explain hoisting in JavaScript.', difficulty: 'easy' as const, timeLimit: 20, maxScore: 10 },
    { text: 'What are closures and how do they work?', difficulty: 'medium' as const, timeLimit: 60, maxScore: 20 },
    { text: 'Explain event delegation in DOM.', difficulty: 'medium' as const, timeLimit: 60, maxScore: 20 },
    { text: 'Implement a debounce function from scratch.', difficulty: 'hard' as const, timeLimit: 120, maxScore: 25 },
    { text: 'Design a basic promise implementation.', difficulty: 'hard' as const, timeLimit: 120, maxScore: 25 }
  ];

  // Check for existing session on mount
  useEffect(() => {
    const savedSession = localStorage.getItem('interview_session');
    if (savedSession) {
      try {
        const session = JSON.parse(savedSession);
        if (session.status !== 'completed') {
          setShowWelcomeBack(true);
        }
      } catch (error) {
        console.error('Failed to parse saved session:', error);
      }
    }
  }, []);

  const handleResumeUpload = (candidateData: CandidateResumeData, extractedData: any) => {
    setCandidateData(candidateData);
    setCurrentStep('info_collection');
    
    // Add welcome message with richer information
    const welcomeMsg: Message = {
      id: '1',
      sender: 'bot',
      content: `Hello ${candidateData.name}! I've processed your resume and extracted comprehensive information including ${candidateData.skills.length} skills, ${candidateData.experience.length} work experiences, and ${candidateData.education.length} educational backgrounds. Let me verify a few details before we begin the interview.`,
      timestamp: new Date()
    };
    
    setMessages([welcomeMsg]);
    
    // Check for missing information
    const missing: string[] = [];
    if (!candidateData.name || candidateData.name === 'Unknown') missing.push('name');
    if (!candidateData.email) missing.push('email');
    if (!candidateData.phone) missing.push('phone');
    
    if (missing.length > 0) {
      setTimeout(() => {
        const infoMsg: Message = {
          id: '2',
          sender: 'bot',
          content: `I need to collect some missing information. Could you please provide your ${missing.join(', ')}?`,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, infoMsg]);
      }, 1000);
    } else {
      setTimeout(() => {
        const skillsText = candidateData.skills.length > 0 ? `\nSkills: ${candidateData.skills.slice(0, 5).join(', ')}${candidateData.skills.length > 5 ? '...' : ''}` : '';
        const expText = candidateData.resumeMetadata?.totalYearsExperience ? `\nExperience: ${candidateData.resumeMetadata.totalYearsExperience} years` : '';
        const seniorityText = candidateData.resumeMetadata?.seniority ? `\nLevel: ${candidateData.resumeMetadata.seniority}` : '';
        
        const confirmMsg: Message = {
          id: '2',
          sender: 'bot',
          content: `Perfect! I have all your information:\n\nName: ${candidateData.name}\nEmail: ${candidateData.email}\nPhone: ${candidateData.phone}${skillsText}${expText}${seniorityText}\n\nShall we begin the interview? This will be a 6-question assessment covering easy, medium, and hard topics.`,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, confirmMsg]);
      }, 1000);
    }
    
    toast({
      title: 'Resume Processed',
      description: `Successfully extracted ${candidateData.skills.length} skills and ${candidateData.experience.length} work experiences.`,
    });
  };

  const handleSendMessage = (message: string) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      content: message,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    
    setIsLoading(true);
    
    // Simulate bot response based on current step
    setTimeout(() => {
      if (currentStep === 'info_collection') {
        if (message.toLowerCase().includes('yes') || message.toLowerCase().includes('begin')) {
          startInterview();
        } else {
          // Handle info collection
          const botResponse: Message = {
            id: (Date.now() + 1).toString(),
            sender: 'bot',
            content: 'Thank you for the information. Are you ready to begin the interview?',
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botResponse]);
        }
      }
      setIsLoading(false);
    }, 1500);
  };

  const startInterview = () => {
    setCurrentStep('interview');
    setIsInterviewActive(true);
    
    const startMsg: Message = {
      id: (Date.now() + 2).toString(),
      sender: 'bot',
      content: 'Excellent! Let\'s begin your interview. You\'ll face 6 questions of varying difficulty. Each question has a time limit. Good luck!',
      timestamp: new Date()
    };
    
    const firstQuestion: Message = {
      id: (Date.now() + 3).toString(),
      sender: 'bot',
      content: questions[0].text,
      timestamp: new Date(),
      isQuestion: true,
      difficulty: questions[0].difficulty,
      timeLimit: questions[0].timeLimit
    };
    
    setMessages(prev => [...prev, startMsg, firstQuestion]);
  };

  const handleAnswerSubmit = (answer: string) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      content: answer,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    
    setIsLoading(true);
    
    setTimeout(() => {
      const nextQuestionIndex = currentQuestionIndex + 1;
      
      if (nextQuestionIndex < questions.length) {
        setCurrentQuestionIndex(nextQuestionIndex);
        const nextQuestion: Message = {
          id: (Date.now() + 1).toString(),
          sender: 'bot',
          content: questions[nextQuestionIndex].text,
          timestamp: new Date(),
          isQuestion: true,
          difficulty: questions[nextQuestionIndex].difficulty,
          timeLimit: questions[nextQuestionIndex].timeLimit
        };
        setMessages(prev => [...prev, nextQuestion]);
      } else {
        // Interview completed
        completeInterview();
      }
      setIsLoading(false);
    }, 2000);
  };

  const completeInterview = () => {
    setIsInterviewActive(false);
    setCurrentStep('completed');
    
    // Calculate mock score //todo: remove mock functionality
    const mockScore = Math.floor(Math.random() * 40) + 70; // 70-110
    setFinalScore(mockScore);
    
    const completionMsg: Message = {
      id: (Date.now() + 1).toString(),
      sender: 'bot',
      content: `Congratulations! You've completed the interview. Your final score is ${mockScore}/110. The interviewer will review your responses and get back to you soon.`,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, completionMsg]);
    
    // Clear saved session
    localStorage.removeItem('interview_session');
    
    toast({
      title: 'Interview Completed',
      description: `You scored ${mockScore}/110 points!`,
    });
  };

  const handleTimeUp = () => {
    toast({
      title: 'Time Up!',
      description: 'Moving to the next question.',
      variant: 'destructive'
    });
    handleAnswerSubmit(''); // Submit empty answer
  };

  const handleResumeInterview = () => {
    setShowWelcomeBack(false);
    // Load saved state logic would go here
    toast({
      title: 'Interview Resumed',
      description: 'Continuing from where you left off.',
    });
  };

  const handleRestartInterview = () => {
    setShowWelcomeBack(false);
    localStorage.removeItem('interview_session');
    // Reset all state
    setCurrentStep('upload');
    setCandidateData(null);
    setMessages([]);
    setIsInterviewActive(false);
    setCurrentQuestionIndex(0);
    setFinalScore(null);
    
    toast({
      title: 'Interview Reset',
      description: 'Starting fresh interview process.',
    });
  };

  const getStepIcon = (step: InterviewStep) => {
    switch (step) {
      case 'upload': return <Upload className="h-5 w-5" />;
      case 'info_collection': return <User className="h-5 w-5" />;
      case 'interview': return <MessageCircle className="h-5 w-5" />;
      case 'completed': return <Trophy className="h-5 w-5" />;
    }
  };

  const getStepLabel = (step: InterviewStep) => {
    switch (step) {
      case 'upload': return 'Upload Resume';
      case 'info_collection': return 'Verify Information';
      case 'interview': return 'Interview Questions';
      case 'completed': return 'Completed';
    }
  };

  const steps: InterviewStep[] = ['upload', 'info_collection', 'interview', 'completed'];
  const currentStepIndex = steps.indexOf(currentStep);

  return (
    <div className="min-h-screen bg-background p-6" data-testid="interviewee-page">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">AI Interview Assistant</h1>
          <p className="text-muted-foreground">Complete your technical interview with our AI-powered system</p>
        </div>

        {/* Progress Steps */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            {steps.map((step, index) => (
              <div key={step} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  index <= currentStepIndex 
                    ? 'bg-primary border-primary text-primary-foreground' 
                    : 'border-muted text-muted-foreground'
                }`}>
                  {index < currentStepIndex ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : (
                    getStepIcon(step)
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div className={`flex-1 h-px mx-4 ${
                    index < currentStepIndex ? 'bg-primary' : 'bg-muted'
                  }`} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between text-sm">
            {steps.map((step, index) => (
              <div key={step} className={`text-center ${
                index <= currentStepIndex ? 'text-foreground font-medium' : 'text-muted-foreground'
              }`}>
                {getStepLabel(step)}
              </div>
            ))}
          </div>
          <Progress value={(currentStepIndex / (steps.length - 1)) * 100} className="mt-4" />
        </Card>

        {/* Main Content */}
        <div className="space-y-6">
          {currentStep === 'upload' && (
            <div className="space-y-4">
              <div className="text-center space-y-2">
                <h2 className="text-xl font-semibold">Upload Your Resume</h2>
                <p className="text-muted-foreground">Upload your PDF or DOCX resume to get started</p>
              </div>
              <ResumeUploader 
                onUploadComplete={handleResumeUpload}
                onError={(error) => toast({ title: 'Upload Error', description: error, variant: 'destructive' })}
              />
            </div>
          )}

          {(currentStep === 'info_collection' || currentStep === 'interview') && (
            <div className="space-y-4">
              <div className="text-center space-y-2">
                <h2 className="text-xl font-semibold">
                  {currentStep === 'info_collection' ? 'Information Verification' : 'Interview in Progress'}
                </h2>
                <p className="text-muted-foreground">
                  {currentStep === 'info_collection' 
                    ? 'Please verify your information and get ready for the interview'
                    : `Question ${currentQuestionIndex + 1} of ${questions.length}`
                  }
                </p>
              </div>
              <ChatBox 
                messages={messages}
                onSendMessage={handleSendMessage}
                isInterviewActive={isInterviewActive}
                currentQuestion={isInterviewActive ? {
                  text: questions[currentQuestionIndex]?.text,
                  difficulty: questions[currentQuestionIndex]?.difficulty,
                  timeLimit: questions[currentQuestionIndex]?.timeLimit,
                  index: currentQuestionIndex + 1,
                  total: questions.length
                } : undefined}
                onTimeUp={handleTimeUp}
                onAnswerSubmit={handleAnswerSubmit}
                isLoading={isLoading}
              />
            </div>
          )}

          {currentStep === 'completed' && (
            <div className="space-y-4">
              <Card className="p-8 text-center">
                <Trophy className="h-16 w-16 text-chart-1 mx-auto mb-4" />
                <h2 className="text-2xl font-bold mb-2">Interview Completed!</h2>
                <p className="text-muted-foreground mb-6">Congratulations on completing your technical interview</p>
                
                {finalScore && (
                  <div className="space-y-4">
                    <div className="text-center">
                      <div className="text-4xl font-bold text-primary mb-2">
                        {finalScore}/110
                      </div>
                      <Badge variant="outline" className="text-lg px-4 py-2">
                        {Math.round((finalScore / 110) * 100)}% Score
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground max-w-md mx-auto">
                      Your responses have been recorded and the interviewer will review them shortly. 
                      You'll receive feedback via email within 24 hours.
                    </div>
                  </div>
                )}

                <Button 
                  onClick={() => window.location.reload()} 
                  variant="outline" 
                  className="mt-6"
                >
                  Start New Interview
                </Button>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Welcome Back Modal */}
      <WelcomeBackModal 
        isOpen={showWelcomeBack}
        onClose={() => setShowWelcomeBack(false)}
        session={{
          name: candidateData?.name,
          currentQuestion: currentQuestionIndex + 1,
          totalQuestions: questions.length,
          timeRemaining: 45,
          lastActivity: new Date(Date.now() - 5 * 60 * 1000)
        }}
        onResumeInterview={handleResumeInterview}
        onRestartInterview={handleRestartInterview}
      />
    </div>
  );
}