import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, AlertTriangle, Calendar, FileText, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAlerts, useMarkAlertRead } from '@/hooks/useAlerts';
import { cn } from '@/lib/utils';
import { format, isToday, isTomorrow } from 'date-fns';

const priorityStyles = {
  urgent: 'bg-destructive/10 border-destructive/30 text-destructive',
  high: 'bg-orange-500/10 border-orange-500/30 text-orange-600',
  medium: 'bg-accent/10 border-accent/30 text-accent',
  low: 'bg-muted border-border text-muted-foreground',
};

const priorityIcons = {
  urgent: AlertTriangle,
  high: AlertTriangle,
  medium: Calendar,
  low: FileText,
};

export function NotificationsDropdown() {
  const navigate = useNavigate();
  const { data: alerts = [], isLoading } = useAlerts();
  const markAlertRead = useMarkAlertRead();

  const unreadCount = alerts.filter(a => !a.isRead).length;
  const urgentCount = alerts.filter(a => (a.priority === 'urgent' || a.priority === 'high') && !a.isRead).length;

  const formatAlertDate = (date: Date) => {
    if (isToday(date)) return 'Today';
    if (isTomorrow(date)) return 'Tomorrow';
    return format(date, 'MMM d');
  };

  const handleAlertClick = (alertId: string, caseId?: string) => {
    markAlertRead.mutate(alertId);
    if (caseId) {
      navigate(`/cases/${caseId}`);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <Badge
              className={cn(
                "absolute -top-1 -right-1 w-5 h-5 p-0 flex items-center justify-center text-xs",
                urgentCount > 0 ? "bg-destructive" : "bg-accent"
              )}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 bg-background border-border shadow-lg">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          {unreadCount > 0 && (
            <Badge variant="secondary" className="text-xs">
              {unreadCount} unread
            </Badge>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <ScrollArea className="h-[300px]">
          {isLoading ? (
            <div className="p-4 text-center text-muted-foreground text-sm">
              Loading...
            </div>
          ) : alerts.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Bell className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm font-medium">No notifications</p>
              <p className="text-xs mt-1">You're all caught up!</p>
            </div>
          ) : (
            alerts.slice(0, 10).map((alert) => {
              const Icon = priorityIcons[alert.priority] || FileText;
              return (
                <DropdownMenuItem
                  key={alert.id}
                  className={cn(
                    "flex items-start gap-3 p-3 cursor-pointer focus:bg-muted",
                    !alert.isRead && "bg-accent/5"
                  )}
                  onClick={() => handleAlertClick(alert.id, alert.caseId)}
                >
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border",
                    priorityStyles[alert.priority]
                  )}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn(
                        "text-sm truncate",
                        !alert.isRead && "font-semibold"
                      )}>
                        {alert.title}
                      </p>
                      {alert.isRead && (
                        <Check className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                      {alert.message}
                    </p>
                    <p className="text-xs text-muted-foreground/70 mt-1">
                      {alert.date && formatAlertDate(alert.date)}
                    </p>
                  </div>
                </DropdownMenuItem>
              );
            })
          )}
        </ScrollArea>
        {alerts.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <div className="p-2">
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-xs"
                onClick={() => navigate('/dashboard')}
              >
                View all alerts
              </Button>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
