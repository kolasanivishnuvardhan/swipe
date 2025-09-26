import { useEffect, useState } from 'react';
import { Progress } from '@/components/ui/progress';
import { Card } from '@/components/ui/card';

interface TimerProps {
  timeLimit: number; // in seconds
  onTimeUp: () => void;
  isActive: boolean;
  onTimeUpdate?: (timeRemaining: number) => void;
}

export default function Timer({ timeLimit, onTimeUp, isActive, onTimeUpdate }: TimerProps) {
  const [timeRemaining, setTimeRemaining] = useState(timeLimit);
  
  useEffect(() => {
    setTimeRemaining(timeLimit);
  }, [timeLimit]);

  useEffect(() => {
    if (!isActive) return;
    
    const interval = setInterval(() => {
      setTimeRemaining(prev => {
        const newTime = Math.max(0, prev - 1);
        onTimeUpdate?.(newTime);
        
        if (newTime === 0) {
          onTimeUp();
          return 0;
        }
        return newTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive, onTimeUp, onTimeUpdate]);

  const progress = (timeRemaining / timeLimit) * 100;
  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  
  // Color changes based on time remaining
  const getProgressColor = () => {
    if (progress > 50) return 'bg-chart-1'; // Green
    if (progress > 20) return 'bg-chart-2'; // Amber
    return 'bg-destructive'; // Red
  };

  return (
    <Card className="p-4 bg-card/50 border-card-border" data-testid="timer-container">
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <div className="text-sm text-muted-foreground mb-2">Time Remaining</div>
          <div className="relative">
            <Progress 
              value={progress} 
              className="h-3"
              data-testid="timer-progress"
            />
            <div className={`absolute inset-0 h-3 rounded-full ${getProgressColor()} transition-all duration-300`} 
                 style={{ width: `${progress}%` }} />
          </div>
        </div>
        <div className="text-right">
          <div className={`text-2xl font-bold tabular-nums ${
            progress > 20 ? 'text-foreground' : 'text-destructive'
          }`} data-testid="timer-display">
            {minutes}:{seconds.toString().padStart(2, '0')}
          </div>
          <div className="text-sm text-muted-foreground">
            {timeLimit >= 60 ? `${Math.floor(timeLimit / 60)}:${(timeLimit % 60).toString().padStart(2, '0')}` : `${timeLimit}s`}
          </div>
        </div>
      </div>
    </Card>
  );
}