import React, { useState } from 'react';
import { useCases } from '@/hooks/useCases';
import { useHearings } from '@/hooks/useHearings';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isToday } from 'date-fns';
import { cn } from '@/lib/utils';

export function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  const { data: cases = [], isLoading: casesLoading } = useCases();
  const { data: hearings = [], isLoading: hearingsLoading } = useHearings();

  const isLoading = casesLoading || hearingsLoading;

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  
  // Get hearings from hearings table
  const hearingsFromTable = hearings.map((h) => {
    const caseInfo = cases.find(c => c.id === h.caseId);
    return {
      ...h,
      caseTitle: caseInfo?.title || 'Unknown Case',
      caseNumber: caseInfo?.caseNumber || 'N/A',
    };
  });

  // Also get hearings from cases' next_hearing_date (if no hearings in table)
  const hearingsFromCases = cases
    .filter(c => c.nextHearingDate)
    .map(c => ({
      id: `case-${c.id}`,
      caseId: c.id,
      date: new Date(c.nextHearingDate!),
      time: '10:00 AM',
      court: c.court || 'Court TBD',
      purpose: 'Scheduled Hearing',
      status: 'scheduled' as const,
      isCompleted: false,
      caseTitle: c.title,
      caseNumber: c.caseNumber || 'N/A',
    }));

  // Combine both sources
  const allHearings = hearingsFromTable.length > 0 
    ? hearingsFromTable 
    : hearingsFromCases;

  const getHearingsForDay = (day: Date) => {
    return allHearings.filter((h) => isSameDay(h.date, day));
  };

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Get first day offset
  const firstDayOffset = monthStart.getDay();
  const paddingDays = Array(firstDayOffset).fill(null);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Hearing Calendar
          </h1>
          <p className="text-muted-foreground">
            Track all your court hearings and important dates
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <Card className="lg:col-span-2">
          <CardHeader className="border-b border-border">
            <div className="flex items-center justify-between">
              <CardTitle className="font-display">
                {format(currentMonth, 'MMMM yyyy')}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentMonth(new Date())}
                >
                  Today
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            {isLoading ? (
              <Skeleton className="h-80" />
            ) : (
              <>
                {/* Week Headers */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {weekDays.map((day) => (
                    <div
                      key={day}
                      className="text-center text-sm font-medium text-muted-foreground py-2"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {paddingDays.map((_, i) => (
                    <div key={`padding-${i}`} className="aspect-square" />
                  ))}
                  {daysInMonth.map((day) => {
                    const dayHearings = getHearingsForDay(day);
                    const hasHearings = dayHearings.length > 0;

                    return (
                      <div
                        key={day.toISOString()}
                        className={cn(
                          'aspect-square p-1 rounded-lg border border-transparent transition-all cursor-pointer hover:border-accent/50',
                          isToday(day) && 'bg-accent/10 border-accent',
                          hasHearings && 'bg-primary/5'
                        )}
                      >
                        <div className="h-full flex flex-col">
                          <span
                            className={cn(
                              'text-sm font-medium text-center',
                              isToday(day) ? 'text-accent' : 'text-foreground'
                            )}
                          >
                            {format(day, 'd')}
                          </span>
                          {hasHearings && (
                            <div className="flex-1 flex flex-col gap-0.5 mt-1 overflow-hidden">
                              {dayHearings.slice(0, 2).map((h, i) => (
                                <div
                                  key={i}
                                  className="text-[10px] bg-accent text-accent-foreground rounded px-1 py-0.5 truncate"
                                >
                                  {h.time}
                                </div>
                              ))}
                              {dayHearings.length > 2 && (
                                <span className="text-[10px] text-muted-foreground">
                                  +{dayHearings.length - 2} more
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Hearings List */}
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-accent" />
              Upcoming Hearings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              [...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-24" />
              ))
            ) : allHearings
              .filter((h) => !h.isCompleted && h.date >= new Date())
              .sort((a, b) => a.date.getTime() - b.date.getTime())
              .length > 0 ? (
              allHearings
                .filter((h) => !h.isCompleted && h.date >= new Date())
                .sort((a, b) => a.date.getTime() - b.date.getTime())
                .slice(0, 5)
                .map((hearing) => (
                  <div
                    key={hearing.id}
                    className="p-3 rounded-lg border border-border hover:border-accent/30 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Badge
                        variant="outline"
                        className={cn(
                          isToday(hearing.date) && 'bg-accent/10 text-accent border-accent'
                        )}
                      >
                        {isToday(hearing.date)
                          ? 'Today'
                          : format(hearing.date, 'dd MMM')}
                      </Badge>
                      <span className="text-sm font-medium text-accent">
                        {hearing.time}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-foreground line-clamp-1 mb-2">
                      {hearing.caseNumber}
                    </p>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <MapPin className="w-3 h-3" />
                        <span className="truncate">{hearing.court}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span className="truncate">{hearing.purpose}</span>
                      </div>
                    </div>
                  </div>
                ))
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <CalendarIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No upcoming hearings</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
