import Timer from '../Timer';
import { useState } from 'react';

export default function TimerExample() {
  const [isActive, setIsActive] = useState(true);
  const [timeLimit] = useState(120); // 2 minutes
  
  const handleTimeUp = () => {
    console.log('Time up triggered!');
    setIsActive(false);
  };
  
  const handleTimeUpdate = (timeRemaining: number) => {
    console.log('Time remaining:', timeRemaining);
  };
  
  return (
    <div className="p-6 space-y-4">
      <h3 className="text-lg font-semibold">Interview Timer</h3>
      <Timer 
        timeLimit={timeLimit}
        onTimeUp={handleTimeUp}
        isActive={isActive}
        onTimeUpdate={handleTimeUpdate}
      />
      <div className="flex gap-2">
        <button 
          onClick={() => setIsActive(!isActive)}
          className="px-3 py-1 bg-primary text-primary-foreground rounded"
        >
          {isActive ? 'Pause' : 'Resume'}
        </button>
      </div>
    </div>
  );
}