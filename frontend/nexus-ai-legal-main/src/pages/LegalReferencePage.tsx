import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Search,
  BookOpen,
  Scale,
  MessageSquare,
  AlertCircle,
  Gavel,
  Shield,
  Lock,
  Check,
} from 'lucide-react';
import { useCanPerformAction } from '@/hooks/useSubscription';
import { lawCodes, searchLegalSections, LegalSection } from '@/data/legalSections';
import { useNavigate } from 'react-router-dom';

export function LegalReferencePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCode, setSelectedCode] = useState('all');
  const [bailFilter, setBailFilter] = useState('all');

  const filteredSections = useMemo(() => {
    let results: LegalSection[] = [];

    if (searchQuery.trim()) {
      results = searchLegalSections(searchQuery);
    } else if (selectedCode !== 'all') {
      const code = lawCodes.find(c => c.code === selectedCode);
      results = code?.sections || [];
    } else {
      results = lawCodes.flatMap(c => c.sections);
    }

    if (bailFilter !== 'all') {
      results = results.filter(s => s.bailableStatus === bailFilter);
    }

    return results;
  }, [searchQuery, selectedCode, bailFilter]);

  const handleAskAI = (section: LegalSection) => {
    navigate('/ai-assistant', {
      state: {
        prefillQuery: `Explain ${section.code} Section ${section.section} – ${section.title}`,
      },
    });
  };

  const { hasFullLegalDbAccess } = useCanPerformAction();
  const hasAccess = hasFullLegalDbAccess();

  const getIcon = (code: string) =>
    code === 'IPC' ? <Gavel className="w-4 h-4" /> :
      code === 'CrPC' ? <Shield className="w-4 h-4" /> :
        <BookOpen className="w-4 h-4" />;

  if (!hasAccess) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold">Legal Reference Library</h1>
          <p className="text-muted-foreground">
            Quick access to Indian legal provisions and procedures
          </p>
        </div>

        <div className="relative min-h-[60vh] flex items-center justify-center rounded-xl bg-muted/20 border border-dashed border-border p-8">
          <div className="absolute inset-0 bg-grid-slate-200/50 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] dark:bg-grid-slate-700/25 pointer-events-none" />

          <Card className="relative z-10 max-w-md w-full shadow-lg border-primary/20">
            <CardHeader className="text-center pb-2">
              <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Lock className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-2xl font-display">Premium Feature</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-center text-muted-foreground">
                Upgrade your plan to access the complete Indian Legal Reference Library with AI-powered insights.
              </p>

              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-green-500/10 flex items-center justify-center flex-shrink-0">
                    <Check className="w-4 h-4 text-green-600 dark:text-green-500" />
                  </div>
                  <span className="text-sm font-medium">Full IPC, CrPC & CPC Access</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-green-500/10 flex items-center justify-center flex-shrink-0">
                    <Check className="w-4 h-4 text-green-600 dark:text-green-500" />
                  </div>
                  <span className="text-sm font-medium">Searchable Case Laws</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-green-500/10 flex items-center justify-center flex-shrink-0">
                    <Check className="w-4 h-4 text-green-600 dark:text-green-500" />
                  </div>
                  <span className="text-sm font-medium">AI Explanations & Summaries</span>
                </div>
              </div>

              <Button
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-md shadow-blue-500/20"
                size="lg"
                onClick={() => navigate('/pricing')}
              >
                View Plans & Upgrade
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold">Legal Reference Library</h1>
        <p className="text-muted-foreground">
          Quick access to Indian legal provisions and procedures
        </p>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              className="pl-10"
              placeholder="Search by section number, keyword, or description (e.g., '420', 'cheating', 'bail')"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Filter Buttons */}
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={bailFilter === 'all' ? 'default' : 'outline'}
              onClick={() => setBailFilter('all')}
              className={bailFilter === 'all' ? 'bg-foreground text-background hover:bg-foreground/90' : ''}
            >
              All
            </Button>
            <Button
              size="sm"
              variant={bailFilter === 'bailable' ? 'default' : 'outline'}
              onClick={() => setBailFilter('bailable')}
              className={bailFilter === 'bailable' ? 'bg-foreground text-background hover:bg-foreground/90' : ''}
            >
              Bailable
            </Button>
            <Button
              size="sm"
              variant={bailFilter === 'non-bailable' ? 'default' : 'outline'}
              onClick={() => setBailFilter('non-bailable')}
              className={bailFilter === 'non-bailable' ? 'bg-foreground text-background hover:bg-foreground/90' : ''}
            >
              Non-Bailable
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Scale className="w-4 h-4" /> Law Codes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <Button
              size="sm"
              variant={selectedCode === 'all' ? 'secondary' : 'ghost'}
              className="w-full justify-start"
              onClick={() => setSelectedCode('all')}
            >
              All Codes
              <Badge className="ml-auto" variant="outline">
                {lawCodes.reduce((a, c) => a + c.sections.length, 0)}
              </Badge>
            </Button>

            {lawCodes.map(code => (
              <Button
                key={code.code}
                size="sm"
                variant={selectedCode === code.code ? 'secondary' : 'ghost'}
                className="w-full justify-start"
                onClick={() => setSelectedCode(code.code)}
              >
                {getIcon(code.code)}
                <span className="ml-2">{code.code}</span>
                <Badge className="ml-auto" variant="outline">
                  {code.sections.length}
                </Badge>
              </Button>
            ))}
          </CardContent>
        </Card>

        {/* ✅ Sections Card with FIXED HEIGHT + SCROLL */}
        <Card className="lg:col-span-3 h-[520px] flex flex-col">
          {/* Header stays fixed */}
          <CardHeader className="border-b">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base">
                {selectedCode === 'all'
                  ? 'All Sections'
                  : lawCodes.find(c => c.code === selectedCode)?.name}
              </CardTitle>
              <Badge variant="secondary">{filteredSections.length} results</Badge>
            </div>
          </CardHeader>

          {/* Scrollable area */}
          <ScrollArea className="flex-1">
            <CardContent className="pt-4 space-y-2">
              {filteredSections.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  No sections found
                </div>
              ) : (
                <Accordion type="multiple" className="space-y-2">
                  {filteredSections.map(section => (
                    <AccordionItem
                      key={`${section.code}-${section.section}`}
                      value={`${section.code}-${section.section}`}
                      className="border rounded-lg"
                    >
                      <AccordionTrigger className="px-4 py-3 hover:no-underline">
                        <div className="flex items-center gap-3 text-left flex-wrap">
                          <Badge variant="outline">{section.code}</Badge>
                          <span className="font-semibold">
                            Section {section.section}
                          </span>
                          {section.bailableStatus && section.bailableStatus !== 'N/A' && (
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${section.bailableStatus === 'bailable'
                                ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                                : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                                }`}
                            >
                              {section.bailableStatus}
                            </span>
                          )}
                          <span className="text-sm text-muted-foreground">
                            {section.title}
                          </span>
                        </div>
                      </AccordionTrigger>

                      <AccordionContent className="px-4 pb-4 space-y-4">
                        <p className="text-sm text-muted-foreground">
                          {section.description}
                        </p>

                        {section.punishment && (
                          <div className="flex gap-2 bg-destructive/10 p-3 rounded-lg">
                            <AlertCircle className="w-4 h-4 text-destructive mt-0.5" />
                            <div>
                              <p className="font-medium text-destructive text-sm">
                                Punishment
                              </p>
                              <p className="text-sm">{section.punishment}</p>
                            </div>
                          </div>
                        )}

                        {/* Keywords Tags */}
                        {section.keywords && section.keywords.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {section.keywords.map((keyword, index) => (
                              <Badge
                                key={index}
                                variant="secondary"
                                className="text-xs font-normal"
                              >
                                {keyword}
                              </Badge>
                            ))}
                          </div>
                        )}

                        {/* Related Sections */}
                        {section.relatedSections && section.relatedSections.length > 0 && (
                          <p className="text-sm text-muted-foreground">
                            <span className="font-medium">Related:</span>{' '}
                            {section.relatedSections.join(', ')}
                          </p>
                        )}

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAskAI(section)}
                          className="mt-2"
                        >
                          <MessageSquare className="w-4 h-4 mr-2" />
                          Ask AI about this section
                        </Button>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
            </CardContent>
          </ScrollArea>
        </Card>
      </div>
    </div>
  );
}
