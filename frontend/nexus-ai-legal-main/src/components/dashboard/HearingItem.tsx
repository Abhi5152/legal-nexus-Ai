import React from 'react';
import { Hearing } from '@/types';
import { cn } from '@/lib/utils';
import { Clock, MapPin, User, FileText } from 'lucide-react';
import { format, isToday, isTomorrow, isPast } from 'date-fns';
import { Badge } from '@/components/ui/badge';

interface HearingItemProps {
  hearing: Hearing;
  caseTitle?: string;
  onClick?: () => void;
}

const statusStyles = {
  scheduled: 'bg-info/10 text-info border-info/30',
  completed: 'bg-success/10 text-success border-success/30',
  adjourned: 'bg-warning/10 text-warning border-warning/30',
  cancelled: 'bg-destructive/10 text-destructive border-destructive/30',
};

export function HearingItem({ hearing, caseTitle, onClick }: HearingItemProps) {
  const isHearingToday = isToday(hearing.date);
  const isHearingTomorrow = isTomorrow(hearing.date);
  const isHearingPast = isPast(hearing.date);

  return (
    <div
      className={cn(
        'bg-card border border-border rounded-lg p-4 transition-all duration-200 hover:shadow-md cursor-pointer',
        isHearingToday && 'ring-2 ring-primary ring-offset-2',
        isHearingPast && hearing.status === 'scheduled' && 'opacity-60'
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className={cn(
              'text-sm font-semibold',
              isHearingToday ? 'text-primary' : isHearingTomorrow ? 'text-info' : 'text-foreground'
            )}>
              {isHearingToday ? 'Today' : isHearingTomorrow ? 'Tomorrow' : format(hearing.date, 'EEE, dd MMM')}
            </span>
            <Badge className={cn('text-xs', statusStyles[hearing.status])}>
              {hearing.status}
            </Badge>
          </div>
          {caseTitle && (
            <p className="text-sm font-medium text-foreground line-clamp-1">
              {caseTitle}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="w-4 h-4 text-primary" />
          <span className="font-medium">{hearing.time}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="w-4 h-4" />
          <span className="truncate">{hearing.court}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <User className="w-4 h-4" />
          <span className="truncate">{hearing.judge}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <FileText className="w-4 h-4" />
          <span className="truncate">{hearing.purpose}</span>
        </div>
      </div>
    </div>
  );
}
