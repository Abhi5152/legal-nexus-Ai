import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { StatCard } from '@/components/dashboard/StatCard';
import { CaseCard } from '@/components/dashboard/CaseCard';
import { AlertItem } from '@/components/dashboard/AlertItem';
import { HearingItem } from '@/components/dashboard/HearingItem';
import { useCases } from '@/hooks/useCases';
import { useAlerts, useMarkAlertRead } from '@/hooks/useAlerts';
import { useHearings } from '@/hooks/useHearings';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CurrentPlanCard } from '@/components/CurrentPlanCard';
import {
  Briefcase,
  Calendar,
  Clock,
  AlertTriangle,
  Plus,
  ArrowRight,
  Scale,
} from 'lucide-react';

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: cases = [], isLoading: casesLoading } = useCases();
  const { data: alerts = [], isLoading: alertsLoading } = useAlerts();
  const { data: hearings = [], isLoading: hearingsLoading } = useHearings();
  const markAlertRead = useMarkAlertRead();

  const activeCases = cases.filter(c => c.status === 'active').length;
  const pendingCases = cases.filter(c => c.status === 'pending').length;
  const urgentAlerts = alerts.filter(a => a.priority === 'urgent' || a.priority === 'high').length;

  const recentCases = cases.slice(0, 3);

  // Get upcoming hearings from hearings table
  const now = new Date();
  now.setHours(0, 0, 0, 0); // Start of today

  const hearingsFromTable = hearings
    .filter(h => !h.isCompleted && h.date >= now)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(hearing => {
      const caseInfo = cases.find(c => c.id === hearing.caseId);
      return {
        ...hearing,
        caseTitle: caseInfo?.title || 'Unknown Case',
        judge: caseInfo?.judge || 'N/A',
      };
    });

  // Also get upcoming hearings from cases' next_hearing_date (if no hearings in table)
  const hearingsFromCases = cases
    .filter(c => c.nextHearingDate && new Date(c.nextHearingDate) >= now)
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
      judge: c.judge || 'N/A',
    }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  // Combine both sources, removing duplicates
  const allUpcomingHearings = hearingsFromTable.length > 0
    ? hearingsFromTable
    : hearingsFromCases;

  const upcomingHearingsList = allUpcomingHearings.slice(0, 4);
  const upcomingHearingsCount = allUpcomingHearings.length;

  const handleAlertClick = (alertId: string) => {
    markAlertRead.mutate(alertId);
  };

  const isLoading = casesLoading || alertsLoading || hearingsLoading;

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, {user?.name?.split(' ')[0] || 'Advocate'}
          </h1>
          <p className="text-muted-foreground">
            Here's what's happening with your cases today.
          </p>
        </div>
        <Button variant="gold" onClick={() => navigate('/cases/new')}>
          <Plus className="w-4 h-4" />
          New Case
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          <>
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </>
        ) : (
          <>
            <StatCard
              title="Active Cases"
              value={activeCases}
              subtitle="Currently in progress"
              icon={Briefcase}
              variant="primary"
            />
            <StatCard
              title="Pending Cases"
              value={pendingCases}
              subtitle="Awaiting action"
              icon={Clock}
              variant="warning"
            />
            <StatCard
              title="Upcoming Hearings"
              value={upcomingHearingsCount}
              subtitle="Next 30 days"
              icon={Calendar}
              variant="accent"
            />
            <StatCard
              title="Urgent Alerts"
              value={urgentAlerts}
              subtitle="Require attention"
              icon={AlertTriangle}
              variant="destructive"
            />
          </>
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Cases */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Recent Cases
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/cases')}>
              View All
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {casesLoading ? (
              <>
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-48" />
                ))}
              </>
            ) : recentCases.length > 0 ? (
              recentCases.map((caseData) => (
                <CaseCard
                  key={caseData.id}
                  caseData={caseData}
                  onClick={() => navigate(`/cases/${caseData.id}`)}
                />
              ))
            ) : null}
            {/* Quick Add Card */}
            <div
              className="bg-muted/50 border-2 border-dashed border-border rounded-xl p-5 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-primary hover:bg-primary/5 transition-all duration-200"
              onClick={() => navigate('/cases/new')}
            >
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Plus className="w-6 h-6 text-primary" />
              </div>
              <p className="text-sm font-medium text-muted-foreground">
                Add New Case
              </p>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Current Plan */}
          <CurrentPlanCard compact />
          {/* Alerts */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-primary" />
                Alerts & Reminders
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {alertsLoading ? (
                [...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-20" />
                ))
              ) : alerts.length > 0 ? (
                alerts.slice(0, 4).map((alert) => (
                  <AlertItem
                    key={alert.id}
                    alert={alert}
                    onClick={() => handleAlertClick(alert.id)}
                  />
                ))
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No alerts</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Hearings */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                Upcoming Hearings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {hearingsLoading ? (
                [...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-24" />
                ))
              ) : upcomingHearingsList.length > 0 ? (
                upcomingHearingsList.map((hearing) => (
                  <HearingItem
                    key={hearing.id}
                    hearing={hearing}
                    caseTitle={hearing.caseTitle}
                  />
                ))
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <Scale className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No upcoming hearings</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
