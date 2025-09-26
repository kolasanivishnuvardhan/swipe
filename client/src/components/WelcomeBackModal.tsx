import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { User, Clock, RefreshCw, Trash2 } from 'lucide-react';

interface CandidateSession {
  name?: string;
  email?: string;
  phone?: string;
  currentQuestion?: number;
  totalQuestions?: number;
  timeRemaining?: number;
  lastActivity?: Date;
}

interface WelcomeBackModalProps {
  isOpen: boolean;
  onClose: () => void;
  session?: CandidateSession;
  onResumeInterview: () => void;
  onRestartInterview: () => void;
}

export default function WelcomeBackModal({ 
  isOpen, 
  onClose, 
  session, 
  onResumeInterview, 
  onRestartInterview 
}: WelcomeBackModalProps) {
  if (!session) return null;

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md" data-testid="welcome-back-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Welcome Back!
          </DialogTitle>
          <DialogDescription>
            We found an unfinished interview session. Would you like to continue where you left off?
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Session Info */}
          <Card className="p-4 bg-muted/30">
            <div className="space-y-3">
              {session.name && (
                <div>
                  <label className="text-sm text-muted-foreground">Candidate</label>
                  <p className="font-medium" data-testid="session-name">{session.name}</p>
                </div>
              )}
              
              {session.currentQuestion && session.totalQuestions && (
                <div>
                  <label className="text-sm text-muted-foreground">Progress</label>
                  <p className="font-medium" data-testid="session-progress">
                    Question {session.currentQuestion} of {session.totalQuestions}
                  </p>
                </div>
              )}
              
              {session.timeRemaining && (
                <div>
                  <label className="text-sm text-muted-foreground">Time Remaining</label>
                  <p className="font-medium flex items-center gap-2" data-testid="session-time">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    {formatTime(session.timeRemaining)}
                  </p>
                </div>
              )}
              
              {session.lastActivity && (
                <div>
                  <label className="text-sm text-muted-foreground">Last Activity</label>
                  <p className="font-medium" data-testid="session-activity">
                    {formatTimeAgo(session.lastActivity)}
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3">
            <Button 
              onClick={onResumeInterview} 
              className="w-full"
              data-testid="resume-interview-button"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Resume Interview
            </Button>
            
            <Button 
              variant="outline" 
              onClick={onRestartInterview}
              className="w-full"
              data-testid="restart-interview-button"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Start Over
            </Button>
          </div>

          <div className="text-xs text-muted-foreground text-center">
            Your progress has been automatically saved. You can resume anytime.
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}