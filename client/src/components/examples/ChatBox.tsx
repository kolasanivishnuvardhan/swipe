import ChatBox from '../ChatBox';
import { useState } from 'react';

interface Message {
  id: string;
  sender: 'bot' | 'user';
  content: string;
  timestamp: Date;
  isQuestion?: boolean;
  difficulty?: 'easy' | 'medium' | 'hard';
  timeLimit?: number;
}

export default function ChatBoxExample() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'bot',
      content: 'Hello! Welcome to the AI Interview Assistant. I\'ll help you through the interview process today.',
      timestamp: new Date(Date.now() - 60000),
    },
    {
      id: '2',
      sender: 'bot',
      content: 'Let\'s start with your first question. This is an easy question worth 10 points.',
      timestamp: new Date(Date.now() - 30000),
      isQuestion: true,
      difficulty: 'easy',
      timeLimit: 20
    },
    {
      id: '3',
      sender: 'bot',
      content: 'What is the difference between let and var in JavaScript?',
      timestamp: new Date(Date.now() - 29000),
      isQuestion: true,
      difficulty: 'easy',
      timeLimit: 20
    },
    {
      id: '4',
      sender: 'user',
      content: 'Let has block scope while var has function scope. Let also prevents hoisting issues.',
      timestamp: new Date(Date.now() - 10000),
    }
  ]);
  
  const [isInterviewActive] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  
  const currentQuestion = {
    text: 'Explain the concept of closures in JavaScript with an example.',
    difficulty: 'medium' as const,
    timeLimit: 60,
    index: 2,
    total: 6
  };
  
  const handleSendMessage = (message: string) => {
    console.log('Sending message:', message);
    const newMessage: Message = {
      id: Date.now().toString(),
      sender: 'user',
      content: message,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
    
    // Simulate bot response
    setIsLoading(true);
    setTimeout(() => {
      const botResponse: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        content: 'Great answer! Let\'s move to the next question.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botResponse]);
      setIsLoading(false);
    }, 1500);
  };
  
  const handleTimeUp = () => {
    console.log('Time up! Auto-submitting answer.');
    // Handle time up logic
  };
  
  const handleAnswerSubmit = (answer: string) => {
    console.log('Answer submitted:', answer);
    handleSendMessage(answer);
  };
  
  return (
    <div className="p-6 max-w-4xl">
      <h3 className="text-lg font-semibold mb-4">AI Interview Chat Interface</h3>
      <ChatBox 
        messages={messages}
        onSendMessage={handleSendMessage}
        isInterviewActive={isInterviewActive}
        currentQuestion={currentQuestion}
        onTimeUp={handleTimeUp}
        onAnswerSubmit={handleAnswerSubmit}
        isLoading={isLoading}
      />
    </div>
  );
}