import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import CandidateTable from '@/components/CandidateTable';
import { Users, Trophy, Clock, CheckCircle } from 'lucide-react';

export default function InterviewerPage() {
  // Mock data for demonstration //todo: remove mock functionality
  const [candidates] = useState([
    {
      id: '1',
      name: 'John Doe',
      email: 'john.doe@example.com',
      phone: '+1 (555) 123-4567',
      finalScore: 95,
      summary: 'Excellent technical skills with strong problem-solving abilities. Demonstrated deep understanding of JavaScript concepts and algorithms. Strong communication and clear explanations.',
      status: 'completed' as const,
      completedAt: new Date('2024-01-15'),
      answers: [
        {
          question: 'What is the difference between let and var in JavaScript?',
          answer: 'Let has block scope while var has function scope. Let also prevents hoisting issues and creates a temporal dead zone, making code more predictable.',
          score: 10,
          maxScore: 10,
          difficulty: 'easy' as const
        },
        {
          question: 'Explain hoisting in JavaScript.',
          answer: 'Hoisting is when variable and function declarations are moved to the top of their scope during compilation. However, only declarations are hoisted, not initializations.',
          score: 9,
          maxScore: 10,
          difficulty: 'easy' as const
        },
        {
          question: 'What are closures and how do they work?',
          answer: 'A closure is when a function has access to variables from its outer/enclosing scope even after the outer function has returned. This creates a persistent lexical environment.',
          score: 18,
          maxScore: 20,
          difficulty: 'medium' as const
        },
        {
          question: 'Explain event delegation in DOM.',
          answer: 'Event delegation uses a single event listener on a parent element to handle events from child elements using event bubbling. This improves performance and handles dynamic content.',
          score: 19,
          maxScore: 20,
          difficulty: 'medium' as const
        },
        {
          question: 'Implement a debounce function from scratch.',
          answer: 'function debounce(func, delay) { let timeoutId; return function(...args) { clearTimeout(timeoutId); timeoutId = setTimeout(() => func.apply(this, args), delay); }; }',
          score: 22,
          maxScore: 25,
          difficulty: 'hard' as const
        },
        {
          question: 'Design a basic promise implementation.',
          answer: 'A promise has three states: pending, fulfilled, rejected. It needs then(), catch(), and finally() methods. Implementation would use callbacks and state management.',
          score: 17,
          maxScore: 25,
          difficulty: 'hard' as const
        }
      ]
    },
    {
      id: '2',
      name: 'Sarah Wilson',
      email: 'sarah.wilson@example.com',
      phone: '+1 (555) 987-6543',
      finalScore: 78,
      summary: 'Good foundational knowledge but struggled with advanced concepts. Shows potential for growth with some mentoring. Strong on basics but needs practice on complex algorithms.',
      status: 'completed' as const,
      completedAt: new Date('2024-01-14'),
      answers: [
        {
          question: 'What is hoisting in JavaScript?',
          answer: 'Hoisting is when variable and function declarations are moved to the top of their scope during compilation.',
          score: 8,
          maxScore: 10,
          difficulty: 'easy' as const
        },
        {
          question: 'Explain event delegation.',
          answer: 'Event delegation is using a single event listener on a parent element to handle events from child elements.',
          score: 15,
          maxScore: 20,
          difficulty: 'medium' as const
        },
        {
          question: 'What are promises in JavaScript?',
          answer: 'Promises are objects that represent the eventual completion or failure of an asynchronous operation.',
          score: 12,
          maxScore: 20,
          difficulty: 'medium' as const
        }
      ]
    },
    {
      id: '3',
      name: 'Alex Chen',
      email: 'alex.chen@example.com',
      phone: '+1 (555) 456-7890',
      status: 'in_progress' as const
    },
    {
      id: '4',
      name: 'Maria Garcia',
      email: 'maria.garcia@example.com',
      phone: '+1 (555) 321-0987',
      status: 'not_started' as const
    },
    {
      id: '5',
      name: 'David Kim',
      email: 'david.kim@example.com',
      phone: '+1 (555) 654-3210',
      finalScore: 62,
      summary: 'Basic understanding of concepts but needs significant improvement. Several gaps in fundamental knowledge that should be addressed.',
      status: 'completed' as const,
      completedAt: new Date('2024-01-13'),
    },
    {
      id: '6',
      name: 'Lisa Brown',
      email: 'lisa.brown@example.com',
      phone: '+1 (555) 789-0123',
      finalScore: 88,
      summary: 'Strong technical foundation with good problem-solving skills. Minor areas for improvement in advanced topics.',
      status: 'completed' as const,
      completedAt: new Date('2024-01-12'),
    }
  ]);
  
  const handleCandidateSelect = (candidate: any) => {
    console.log('Selected candidate for detailed review:', candidate);
  };
  
  // Calculate statistics
  const completedCandidates = candidates.filter(c => c.status === 'completed');
  const averageScore = completedCandidates.length > 0 
    ? Math.round(completedCandidates.reduce((sum, c) => sum + (c.finalScore || 0), 0) / completedCandidates.length)
    : 0;
  const highPerformers = completedCandidates.filter(c => (c.finalScore || 0) >= 85).length;
  
  return (
    <div className="min-h-screen bg-background p-6" data-testid="interviewer-page">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Interviewer Dashboard</h1>
          <p className="text-muted-foreground">Review candidate performance and manage interview results</p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold">{candidates.length}</div>
                <div className="text-sm text-muted-foreground">Total Candidates</div>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-chart-1/10 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-chart-1" />
              </div>
              <div>
                <div className="text-2xl font-bold">{completedCandidates.length}</div>
                <div className="text-sm text-muted-foreground">Completed</div>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-chart-2/10 flex items-center justify-center">
                <Trophy className="h-5 w-5 text-chart-2" />
              </div>
              <div>
                <div className="text-2xl font-bold">{averageScore}</div>
                <div className="text-sm text-muted-foreground">Average Score</div>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-chart-1/10 flex items-center justify-center">
                <Trophy className="h-5 w-5 text-chart-1" />
              </div>
              <div>
                <div className="text-2xl font-bold">{highPerformers}</div>
                <div className="text-sm text-muted-foreground">High Performers (85+)</div>
              </div>
            </div>
          </Card>
        </div>

        {/* Status Overview */}
        <Card className="p-4">
          <h3 className="font-semibold mb-3">Interview Status Overview</h3>
          <div className="flex flex-wrap gap-3">
            <Badge variant="outline" className="gap-2">
              <div className="w-2 h-2 rounded-full bg-chart-1" />
              Completed: {candidates.filter(c => c.status === 'completed').length}
            </Badge>
            <Badge variant="outline" className="gap-2">
              <div className="w-2 h-2 rounded-full bg-chart-2" />
              In Progress: {candidates.filter(c => c.status === 'in_progress').length}
            </Badge>
            <Badge variant="outline" className="gap-2">
              <div className="w-2 h-2 rounded-full bg-muted" />
              Collecting Info: {candidates.filter(c => c.status === 'collecting_info').length}
            </Badge>
            <Badge variant="outline" className="gap-2">
              <div className="w-2 h-2 rounded-full bg-secondary" />
              Not Started: {candidates.filter(c => c.status === 'not_started').length}
            </Badge>
          </div>
        </Card>

        {/* Candidate Table */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Candidate Results</h2>
            <Badge variant="outline">
              Showing all interviews
            </Badge>
          </div>
          
          <CandidateTable 
            candidates={candidates}
            onCandidateSelect={handleCandidateSelect}
          />
        </div>
      </div>
    </div>
  );
}