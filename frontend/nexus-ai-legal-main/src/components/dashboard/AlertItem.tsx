import React from 'react';
import { Alert } from '@/types';
import { cn } from '@/lib/utils';
import { Bell, Calendar, FileText, Briefcase, AlertCircle } from 'lucide-react';
import { format, isToday, isTomorrow } from 'date-fns';

interface AlertItemProps {
  alert: Alert;
  onClick?: () => void;
}

const alertIcons = {
  hearing: Calendar,
  deadline: AlertCircle,
  document: FileText,
  case_update: Briefcase,
};

const priorityStyles = {
  low: 'border-l-muted-foreground',
  medium: 'border-l-info',
  high: 'border-l-warning',
  urgent: 'border-l-destructive animate-pulse-accent',
};

export function AlertItem({ alert, onClick }: AlertItemProps) {
  const Icon = alert.type ? alertIcons[alert.type] : Bell;
  const alertDate = alert.date || alert.dueDate || new Date();
  
  const getDateLabel = (date: Date) => {
    if (isToday(date)) return 'Today';
    if (isTomorrow(date)) return 'Tomorrow';
    return format(date, 'dd MMM');
  };

  return (
    <div
      className={cn(
        'bg-card border border-border rounded-lg p-4 border-l-4 transition-all duration-200 hover:shadow-md cursor-pointer',
        priorityStyles[alert.priority],
        !alert.isRead && 'bg-primary/5'
      )}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        <div className={cn(
          'p-2 rounded-lg',
          alert.priority === 'urgent' ? 'bg-destructive/10' : 'bg-muted'
        )}>
          <Icon className={cn(
            'w-4 h-4',
            alert.priority === 'urgent' ? 'text-destructive' : 'text-muted-foreground'
          )} />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h4 className={cn(
              'text-sm font-medium truncate',
              !alert.isRead && 'font-semibold'
            )}>
              {alert.title}
            </h4>
            <span className={cn(
              'text-xs font-medium flex-shrink-0',
              isToday(alertDate) || isTomorrow(alertDate) ? 'text-primary' : 'text-muted-foreground'
            )}>
              {getDateLabel(alertDate)}
            </span>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2">
            {alert.message}
          </p>
        </div>
      </div>
    </div>
  );
}
