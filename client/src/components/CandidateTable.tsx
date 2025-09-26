import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Search, Eye, Trophy, User, Mail, Phone } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  finalScore?: number;
  summary?: string;
  status: 'not_started' | 'collecting_info' | 'in_progress' | 'completed';
  completedAt?: Date;
  answers?: {
    question: string;
    answer: string;
    score: number;
    maxScore: number;
    difficulty: 'easy' | 'medium' | 'hard';
  }[];
}

interface CandidateTableProps {
  candidates: Candidate[];
  onCandidateSelect?: (candidate: Candidate) => void;
}

export default function CandidateTable({ candidates, onCandidateSelect }: CandidateTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);

  const filteredCandidates = candidates.filter(candidate => 
    candidate.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    candidate.email.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => (b.finalScore || 0) - (a.finalScore || 0));

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-chart-1 text-white';
      case 'in_progress': return 'bg-chart-2 text-white';
      case 'collecting_info': return 'bg-muted text-muted-foreground';
      default: return 'bg-secondary text-secondary-foreground';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-chart-1';
    if (score >= 70) return 'text-chart-2';
    if (score >= 50) return 'text-foreground';
    return 'text-destructive';
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-chart-1 text-white';
      case 'medium': return 'bg-chart-2 text-white';
      case 'hard': return 'bg-destructive text-destructive-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="space-y-4" data-testid="candidate-table">
      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search candidates by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="search-input"
          />
        </div>
        <Badge variant="outline" className="whitespace-nowrap">
          {filteredCandidates.length} candidates
        </Badge>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr className="border-b border-border">
                <th className="text-left p-4 font-medium text-muted-foreground">Candidate</th>
                <th className="text-left p-4 font-medium text-muted-foreground">Contact</th>
                <th className="text-left p-4 font-medium text-muted-foreground">Status</th>
                <th className="text-left p-4 font-medium text-muted-foreground">Score</th>
                <th className="text-left p-4 font-medium text-muted-foreground">Summary</th>
                <th className="text-left p-4 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCandidates.map((candidate) => (
                <tr 
                  key={candidate.id} 
                  className="border-b border-border hover-elevate cursor-pointer transition-colors"
                  onClick={() => onCandidateSelect?.(candidate)}
                  data-testid={`candidate-row-${candidate.id}`}
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium" data-testid="candidate-name">{candidate.name}</p>
                        {candidate.completedAt && (
                          <p className="text-sm text-muted-foreground">
                            {candidate.completedAt.toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-3 w-3 text-muted-foreground" />
                        <span data-testid="candidate-email">{candidate.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-3 w-3 text-muted-foreground" />
                        <span data-testid="candidate-phone">{candidate.phone}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <Badge className={getStatusColor(candidate.status)} data-testid="candidate-status">
                      {candidate.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="p-4">
                    {candidate.finalScore !== undefined ? (
                      <div className="flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-muted-foreground" />
                        <span className={cn('font-bold text-lg', getScoreColor(candidate.finalScore))} data-testid="candidate-score">
                          {candidate.finalScore}/110
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className="p-4 max-w-xs">
                    {candidate.summary ? (
                      <p className="text-sm text-muted-foreground line-clamp-2" data-testid="candidate-summary">
                        {candidate.summary}
                      </p>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className="p-4">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCandidate(candidate);
                          }}
                          data-testid="view-details-button"
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Details
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle className="flex items-center gap-2">
                            <User className="h-5 w-5" />
                            {selectedCandidate?.name} - Interview Details
                          </DialogTitle>
                        </DialogHeader>
                        
                        {selectedCandidate && (
                          <div className="space-y-6">
                            {/* Profile Info */}
                            <Card className="p-4">
                              <h3 className="font-semibold mb-3">Profile Information</h3>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                  <label className="text-sm text-muted-foreground">Name</label>
                                  <p className="font-medium">{selectedCandidate.name}</p>
                                </div>
                                <div>
                                  <label className="text-sm text-muted-foreground">Email</label>
                                  <p className="font-medium">{selectedCandidate.email}</p>
                                </div>
                                <div>
                                  <label className="text-sm text-muted-foreground">Phone</label>
                                  <p className="font-medium">{selectedCandidate.phone}</p>
                                </div>
                              </div>
                            </Card>

                            {/* Score Overview */}
                            {selectedCandidate.finalScore !== undefined && (
                              <Card className="p-4">
                                <h3 className="font-semibold mb-3">Score Overview</h3>
                                <div className="flex items-center gap-4">
                                  <div className="text-center">
                                    <div className={cn('text-3xl font-bold', getScoreColor(selectedCandidate.finalScore))}>
                                      {selectedCandidate.finalScore}/110
                                    </div>
                                    <div className="text-sm text-muted-foreground">Final Score</div>
                                  </div>
                                  <div className="text-center">
                                    <div className={cn('text-2xl font-bold', getScoreColor((selectedCandidate.finalScore / 110) * 100))}>
                                      {Math.round((selectedCandidate.finalScore / 110) * 100)}%
                                    </div>
                                    <div className="text-sm text-muted-foreground">Percentage</div>
                                  </div>
                                </div>
                                {selectedCandidate.summary && (
                                  <div className="mt-4 p-3 bg-muted/50 rounded-md">
                                    <h4 className="font-medium mb-2">Performance Summary</h4>
                                    <p className="text-sm text-muted-foreground">{selectedCandidate.summary}</p>
                                  </div>
                                )}
                              </Card>
                            )}

                            {/* Question & Answers */}
                            {selectedCandidate.answers && selectedCandidate.answers.length > 0 && (
                              <Card className="p-4">
                                <h3 className="font-semibold mb-3">Interview Questions & Answers</h3>
                                <div className="space-y-4">
                                  {selectedCandidate.answers.map((qa, index) => (
                                    <div key={index} className="border border-border rounded-lg p-4">
                                      <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                          <Badge variant="outline">Q{index + 1}</Badge>
                                          <Badge className={getDifficultyColor(qa.difficulty)}>
                                            {qa.difficulty}
                                          </Badge>
                                        </div>
                                        <div className={cn('font-bold', getScoreColor((qa.score / qa.maxScore) * 100))}>
                                          {qa.score}/{qa.maxScore}
                                        </div>
                                      </div>
                                      <div className="space-y-3">
                                        <div>
                                          <h4 className="font-medium text-sm text-muted-foreground mb-1">Question:</h4>
                                          <p className="text-sm">{qa.question}</p>
                                        </div>
                                        <div>
                                          <h4 className="font-medium text-sm text-muted-foreground mb-1">Answer:</h4>
                                          <p className="text-sm bg-muted/30 p-3 rounded">{qa.answer || 'No answer provided'}</p>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </Card>
                            )}
                          </div>
                        )}
                      </DialogContent>
                    </Dialog>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {filteredCandidates.length === 0 && (
        <Card className="p-8 text-center">
          <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold mb-2">No candidates found</h3>
          <p className="text-muted-foreground">
            {searchTerm ? 'Try adjusting your search criteria.' : 'No candidates have taken interviews yet.'}
          </p>
        </Card>
      )}
    </div>
  );
}