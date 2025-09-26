import { useState, useRef, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Bot, User, Send, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import Timer from './Timer';

interface Message {
  id: string;
  sender: 'bot' | 'user';
  content: string;
  timestamp: Date;
  isQuestion?: boolean;
  difficulty?: 'easy' | 'medium' | 'hard';
  timeLimit?: number;
}

interface ChatBoxProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
  isInterviewActive?: boolean;
  currentQuestion?: {
    text: string;
    difficulty: 'easy' | 'medium' | 'hard';
    timeLimit: number;
    index: number;
    total: number;
  };
  onTimeUp?: () => void;
  onAnswerSubmit?: (answer: string) => void;
  isLoading?: boolean;
}

export default function ChatBox({ 
  messages, 
  onSendMessage, 
  isInterviewActive = false,
  currentQuestion,
  onTimeUp,
  onAnswerSubmit,
  isLoading = false
}: ChatBoxProps) {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    
    if (isInterviewActive && currentQuestion && onAnswerSubmit) {
      onAnswerSubmit(inputValue.trim());
    } else {
      onSendMessage(inputValue.trim());
    }
    setInputValue('');
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-chart-1 text-white';
      case 'medium': return 'bg-chart-2 text-white';
      case 'hard': return 'bg-destructive text-destructive-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="flex flex-col h-[600px]" data-testid="chat-container">
      {/* Header with progress */}
      {isInterviewActive && currentQuestion && (
        <div className="p-4 border-b border-border bg-muted/30">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                Question {currentQuestion.index} of {currentQuestion.total}
              </Badge>
              <Badge className={getDifficultyColor(currentQuestion.difficulty)}>
                {currentQuestion.difficulty}
              </Badge>
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatTime(currentQuestion.timeLimit)}
              </span>
            </div>
          </div>
          <Progress 
            value={(currentQuestion.index / currentQuestion.total) * 100} 
            className="h-2"
            data-testid="interview-progress"
          />
        </div>
      )}

      {/* Timer */}
      {isInterviewActive && currentQuestion && onTimeUp && (
        <div className="p-4 border-b border-border">
          <Timer 
            timeLimit={currentQuestion.timeLimit}
            onTimeUp={onTimeUp}
            isActive={true}
          />
        </div>
      )}

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4">
          {messages.map((message) => (
            <div 
              key={message.id}
              className={cn(
                "flex gap-3",
                message.sender === 'user' ? 'justify-end' : 'justify-start'
              )}
              data-testid={`message-${message.sender}`}
            >
              {message.sender === 'bot' && (
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                    <Bot className="h-4 w-4 text-primary-foreground" />
                  </div>
                </div>
              )}
              
              <div className={cn(
                "max-w-[80%] rounded-lg px-4 py-3",
                message.sender === 'user' 
                  ? 'bg-primary text-primary-foreground ml-auto' 
                  : 'bg-muted text-muted-foreground',
                message.isQuestion && 'border-l-4 border-l-primary bg-primary/5'
              )}>
                {message.isQuestion && (
                  <div className="flex items-center gap-2 mb-2">
                    <Badge className={getDifficultyColor(message.difficulty || 'easy')}>
                      {message.difficulty}
                    </Badge>
                    {message.timeLimit && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTime(message.timeLimit)}
                      </span>
                    )}
                  </div>
                )}
                <p className="text-sm leading-relaxed">{message.content}</p>
                <div className="text-xs opacity-70 mt-2">
                  {message.timestamp.toLocaleTimeString()}
                </div>
              </div>
              
              {message.sender === 'user' && (
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                    <User className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              )}
            </div>
          ))}
          
          {isLoading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <Bot className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="bg-muted rounded-lg px-4 py-3">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                </div>
              </div>
            </div>
          )}
        </div>
        <div ref={messagesEndRef} />
      </ScrollArea>

      {/* Input */}
      <div className="p-4 border-t border-border">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={isInterviewActive && currentQuestion ? "Type your answer..." : "Type your message..."}
            disabled={isLoading}
            className="flex-1"
            data-testid="chat-input"
          />
          <Button 
            type="submit" 
            disabled={!inputValue.trim() || isLoading}
            size="icon"
            data-testid="send-button"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </Card>
  );
}