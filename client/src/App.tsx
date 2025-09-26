import { Switch, Route, Link, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Moon, Sun, User, Users, FileText, Brain } from "lucide-react";
import { useEffect, useState } from "react";
import NotFound from "@/pages/not-found";
import IntervieweePage from "@/pages/IntervieweePage";
import InterviewerPage from "@/pages/InterviewerPage";

// Dark mode hook
function useDarkMode() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('darkMode') === 'true' || 
             (!localStorage.getItem('darkMode') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('darkMode', isDark.toString());
  }, [isDark]);

  return [isDark, setIsDark] as const;
}

function ThemeToggle() {
  const [isDark, setIsDark] = useDarkMode();
  
  return (
    <Button
      variant="outline"
      size="icon"
      onClick={() => setIsDark(!isDark)}
      data-testid="theme-toggle"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}

function Navigation() {
  const [location] = useLocation();
  const currentTab = location === '/interviewer' ? 'interviewer' : 'interviewee';
  
  return (
    <div className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo and Title */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Brain className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground">AI Interview Assistant</h1>
              <p className="text-xs text-muted-foreground">Professional Interview Management</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-4">
            <Tabs value={currentTab} className="w-auto">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="interviewee" asChild>
                  <Link href="/" className="flex items-center gap-2" data-testid="nav-interviewee">
                    <User className="h-4 w-4" />
                    Interviewee
                  </Link>
                </TabsTrigger>
                <TabsTrigger value="interviewer" asChild>
                  <Link href="/interviewer" className="flex items-center gap-2" data-testid="nav-interviewer">
                    <Users className="h-4 w-4" />
                    Interviewer
                  </Link>
                </TabsTrigger>
              </TabsList>
            </Tabs>
            
            <ThemeToggle />
          </div>
        </div>
      </div>
    </div>
  );
}

function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto p-6 space-y-8">
        {/* Welcome Section */}
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <Brain className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-4xl font-bold text-foreground">Welcome to AI Interview Assistant</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            A comprehensive platform for conducting and managing technical interviews powered by AI
          </p>
        </div>

        {/* Role Selection */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Interviewee Card */}
          <Card className="p-6 hover-elevate transition-all duration-300">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <User className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">I'm a Candidate</h3>
                <p className="text-muted-foreground mb-4">
                  Take your technical interview with our AI-powered system. Upload your resume, 
                  answer questions, and get immediate feedback.
                </p>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span>Resume upload & parsing</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Brain className="h-4 w-4 text-muted-foreground" />
                    <span>AI-guided interview process</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Badge variant="outline" className="text-xs">
                      6 Questions • 3 Difficulty Levels
                    </Badge>
                  </div>
                </div>
              </div>
              <Link href="/interview">
                <Button className="w-full" data-testid="start-interview-button">
                  Start Interview
                </Button>
              </Link>
            </div>
          </Card>

          {/* Interviewer Card */}
          <Card className="p-6 hover-elevate transition-all duration-300">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-lg bg-chart-1/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-chart-1" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">I'm an Interviewer</h3>
                <p className="text-muted-foreground mb-4">
                  Review candidate performance, analyze responses, and manage interview results 
                  through our comprehensive dashboard.
                </p>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>Candidate management</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Badge variant="outline" className="text-xs">
                      Performance Analytics
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Badge variant="outline" className="text-xs">
                      Detailed Q&A Review
                    </Badge>
                  </div>
                </div>
              </div>
              <Link href="/interviewer">
                <Button variant="outline" className="w-full" data-testid="open-dashboard-button">
                  Open Dashboard
                </Button>
              </Link>
            </div>
          </Card>
        </div>

        {/* Features Overview */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Platform Features</h3>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="text-center space-y-2">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mx-auto">
                <FileText className="h-5 w-5 text-primary" />
              </div>
              <h4 className="font-medium">Smart Resume Parsing</h4>
              <p className="text-sm text-muted-foreground">Automatic extraction of candidate information from PDF and DOCX files</p>
            </div>
            <div className="text-center space-y-2">
              <div className="w-10 h-10 rounded-lg bg-chart-2/10 flex items-center justify-center mx-auto">
                <Brain className="h-5 w-5 text-chart-2" />
              </div>
              <h4 className="font-medium">AI-Powered Interviews</h4>
              <p className="text-sm text-muted-foreground">Intelligent question generation and automated scoring system</p>
            </div>
            <div className="text-center space-y-2">
              <div className="w-10 h-10 rounded-lg bg-chart-1/10 flex items-center justify-center mx-auto">
                <Users className="h-5 w-5 text-chart-1" />
              </div>
              <h4 className="font-medium">Comprehensive Analytics</h4>
              <p className="text-sm text-muted-foreground">Detailed performance analysis and candidate comparison tools</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/interview" component={IntervieweePage} />
      <Route path="/interviewer" component={InterviewerPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen bg-background">
          <Navigation />
          <Router />
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
