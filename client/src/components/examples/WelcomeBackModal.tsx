import WelcomeBackModal from '../WelcomeBackModal';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

export default function WelcomeBackModalExample() {
  const [isOpen, setIsOpen] = useState(false);
  
  // Mock session data //todo: remove mock functionality
  const mockSession = {
    name: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+1 (555) 123-4567',
    currentQuestion: 3,
    totalQuestions: 6,
    timeRemaining: 45,
    lastActivity: new Date(Date.now() - 10 * 60 * 1000) // 10 minutes ago
  };
  
  const handleResumeInterview = () => {
    console.log('Resuming interview...');
    setIsOpen(false);
  };
  
  const handleRestartInterview = () => {
    console.log('Restarting interview...');
    setIsOpen(false);
  };
  
  return (
    <div className="p-6 space-y-4">
      <h3 className="text-lg font-semibold">Welcome Back Modal</h3>
      <Button onClick={() => setIsOpen(true)}>
        Open Welcome Back Modal
      </Button>
      
      <WelcomeBackModal 
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        session={mockSession}
        onResumeInterview={handleResumeInterview}
        onRestartInterview={handleRestartInterview}
      />
    </div>
  );
}