import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCases } from '@/hooks/useCases';
import { CaseCard } from '@/components/dashboard/CaseCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Search, Filter, LayoutGrid, List, Scale } from 'lucide-react';
import { Case } from '@/types';

export function CasesPage() {
  const navigate = useNavigate();
  const { data: cases = [], isLoading } = useCases();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filteredCases = cases.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.caseNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.clientName.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchesType = typeFilter === 'all' || c.caseType === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const casesByStatus = {
    all: filteredCases,
    active: filteredCases.filter((c) => c.status === 'active'),
    pending: filteredCases.filter((c) => c.status === 'pending'),
    closed: filteredCases.filter((c) => c.status === 'closed'),
  };

  const allCasesCount = cases.length;
  const activeCasesCount = cases.filter((c) => c.status === 'active').length;
  const pendingCasesCount = cases.filter((c) => c.status === 'pending').length;
  const closedCasesCount = cases.filter((c) => c.status === 'closed').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Case Management
          </h1>
          <p className="text-muted-foreground">
            Manage and track all your legal cases
          </p>
        </div>
        <Button variant="gold" onClick={() => navigate('/cases/new')}>
          <Plus className="w-4 h-4" />
          New Case
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search cases by title, number, or client..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Case Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="civil">Civil</SelectItem>
            <SelectItem value="criminal">Criminal</SelectItem>
            <SelectItem value="corporate">Corporate</SelectItem>
            <SelectItem value="family">Family</SelectItem>
            <SelectItem value="property">Property</SelectItem>
            <SelectItem value="constitutional">Constitutional</SelectItem>
            <SelectItem value="taxation">Taxation</SelectItem>
            <SelectItem value="labor">Labor</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1 border border-border rounded-md p-1">
          <Button
            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-8 w-8"
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid className="w-4 h-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-8 w-8"
            onClick={() => setViewMode('list')}
          >
            <List className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="all" onValueChange={(v) => setStatusFilter(v)}>
        <TabsList className="bg-muted/50">
          <TabsTrigger value="all">
            All Cases ({allCasesCount})
          </TabsTrigger>
          <TabsTrigger value="active">
            Active ({activeCasesCount})
          </TabsTrigger>
          <TabsTrigger value="pending">
            Pending ({pendingCasesCount})
          </TabsTrigger>
          <TabsTrigger value="closed">
            Closed ({closedCasesCount})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-6">
          <CaseGrid cases={filteredCases} viewMode={viewMode} navigate={navigate} isLoading={isLoading} />
        </TabsContent>
        <TabsContent value="active" className="mt-6">
          <CaseGrid cases={casesByStatus.active} viewMode={viewMode} navigate={navigate} isLoading={isLoading} />
        </TabsContent>
        <TabsContent value="pending" className="mt-6">
          <CaseGrid cases={casesByStatus.pending} viewMode={viewMode} navigate={navigate} isLoading={isLoading} />
        </TabsContent>
        <TabsContent value="closed" className="mt-6">
          <CaseGrid cases={casesByStatus.closed} viewMode={viewMode} navigate={navigate} isLoading={isLoading} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CaseGrid({
  cases,
  viewMode,
  navigate,
  isLoading,
}: {
  cases: Case[];
  viewMode: 'grid' | 'list';
  navigate: (path: string) => void;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className={
        viewMode === 'grid'
          ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
          : 'space-y-4'
      }>
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-48" />
        ))}
      </div>
    );
  }

  if (cases.length === 0) {
    return (
      <div className="text-center py-12">
        <Scale className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
        <p className="text-muted-foreground">No cases found matching your filters.</p>
        <Button 
          variant="outline" 
          className="mt-4"
          onClick={() => navigate('/cases/new')}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Your First Case
        </Button>
      </div>
    );
  }

  return (
    <div
      className={
        viewMode === 'grid'
          ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
          : 'space-y-4'
      }
    >
      {cases.map((caseData) => (
        <CaseCard
          key={caseData.id}
          caseData={caseData}
          compact={viewMode === 'list'}
          onClick={() => navigate(`/cases/${caseData.id}`)}
        />
      ))}
    </div>
  );
}
