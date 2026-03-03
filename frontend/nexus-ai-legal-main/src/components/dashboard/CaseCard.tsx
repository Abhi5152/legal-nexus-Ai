import React from 'react';
import { Case } from '@/types';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, MapPin, User, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';

interface CaseCardProps {
  caseData: Case;
  onClick?: () => void;
  compact?: boolean;
}

const statusColors = {
  active: 'bg-success/10 text-success border-success/30',
  pending: 'bg-warning/10 text-warning border-warning/30',
  closed: 'bg-muted text-muted-foreground border-muted',
  on_hold: 'bg-info/10 text-info border-info/30',
  upcoming: 'bg-primary/10 text-primary border-primary/30',
};

const caseTypeLabels = {
  civil: 'Civil',
  criminal: 'Criminal',
  corporate: 'Corporate',
  family: 'Family',
  property: 'Property',
  labour: 'Labour',
  tax: 'Tax',
  constitutional: 'Constitutional',
  other: 'Other',
};

export function CaseCard({ caseData, onClick, compact = false }: CaseCardProps) {
  return (
    <div
      className={cn(
        'bg-card border border-border rounded-xl p-5 transition-all duration-200 hover:shadow-lg hover:border-primary/30 cursor-pointer group animate-slide-up',
        compact && 'p-4'
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="space-y-1">
          <p className="text-xs font-mono text-muted-foreground">{caseData.caseNumber}</p>
          <h3 className={cn(
            'font-display font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors',
            compact ? 'text-sm' : 'text-base'
          )}>
            {caseData.title}
          </h3>
        </div>
        <Badge className={cn('capitalize', statusColors[caseData.status])}>
          {caseData.status.replace('_', ' ')}
        </Badge>
      </div>

      {!compact && (
        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
          {caseData.description}
        </p>
      )}

      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <User className="w-4 h-4" />
          <span className="truncate">{caseData.clientName}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="w-4 h-4" />
          <span className="truncate">{caseData.court}</span>
        </div>
        {caseData.nextHearingDate && (
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="text-primary font-medium">
              Next: {format(caseData.nextHearingDate, 'dd MMM yyyy')}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-border">
        <Badge variant="outline" className="text-xs">
          {caseTypeLabels[caseData.caseType]}
        </Badge>
        <Button variant="ghost" size="sm" className="text-primary hover:text-primary group-hover:translate-x-1 transition-transform">
          View Details
          <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}
