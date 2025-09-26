import CandidateTable from '../CandidateTable';

export default function CandidateTableExample() {
  // Mock data for demonstration //todo: remove mock functionality
  const mockCandidates = [
    {
      id: '1',
      name: 'John Doe',
      email: 'john.doe@example.com',
      phone: '+1 (555) 123-4567',
      finalScore: 95,
      summary: 'Excellent technical skills with strong problem-solving abilities. Demonstrated deep understanding of JavaScript concepts and algorithms.',
      status: 'completed' as const,
      completedAt: new Date('2024-01-15'),
      answers: [
        {
          question: 'What is the difference between let and var in JavaScript?',
          answer: 'Let has block scope while var has function scope. Let also prevents hoisting issues and temporal dead zone.',
          score: 10,
          maxScore: 10,
          difficulty: 'easy' as const
        },
        {
          question: 'Explain closures in JavaScript.',
          answer: 'A closure is when a function has access to variables from its outer/enclosing scope even after the outer function has returned.',
          score: 18,
          maxScore: 20,
          difficulty: 'medium' as const
        },
        {
          question: 'Implement a debounce function.',
          answer: 'function debounce(func, delay) { let timeoutId; return function(...args) { clearTimeout(timeoutId); timeoutId = setTimeout(() => func.apply(this, args), delay); }; }',
          score: 22,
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
      summary: 'Good foundational knowledge but struggled with advanced concepts. Shows potential for growth.',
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
    }
  ];
  
  const handleCandidateSelect = (candidate: any) => {
    console.log('Selected candidate:', candidate);
  };
  
  return (
    <div className="p-6">
      <h3 className="text-lg font-semibold mb-4">Interviewer Dashboard</h3>
      <CandidateTable 
        candidates={mockCandidates}
        onCandidateSelect={handleCandidateSelect}
      />
    </div>
  );
}