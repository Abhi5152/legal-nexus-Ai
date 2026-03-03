import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Crown, Sparkles, Zap, Building2, ArrowRight, MessageSquare, FolderOpen, FileText, ArrowUp } from 'lucide-react';
import { useSubscription, useUsageStats, SUBSCRIPTION_TIERS, SubscriptionTier } from '@/hooks/useSubscription';

const TIER_ICONS: Record<SubscriptionTier, React.ElementType> = {
    free: Sparkles,
    starter: Zap,
    pro: Crown,
    firm: Building2,
};

const TIER_COLORS: Record<SubscriptionTier, string> = {
    free: 'from-gray-500 to-gray-600',
    starter: 'from-blue-400 to-blue-500',
    pro: 'from-blue-600 to-blue-700',
    firm: 'from-purple-500 to-indigo-600',
};

interface CurrentPlanCardProps {
    compact?: boolean;
}

export function CurrentPlanCard({ compact = false }: CurrentPlanCardProps) {
    const navigate = useNavigate();
    const { data: subscription, isLoading: subscriptionLoading } = useSubscription();
    const { data: usage, isLoading: usageLoading } = useUsageStats();

    const tier = subscription?.tier || 'free';
    const tierInfo = SUBSCRIPTION_TIERS[tier];
    const limits = tierInfo.limits;
    const TierIcon = TIER_ICONS[tier];
    const tierColor = TIER_COLORS[tier];

    const isLoading = subscriptionLoading || usageLoading;

    // Calculate usage percentages
    const casesUsed = usage?.casesCount || 0;
    const casesLimit = limits.cases || 999;
    const casesPercentage = limits.cases ? Math.min((casesUsed / casesLimit) * 100, 100) : 0;

    const docsUsed = usage?.documentsCount || 0;
    const docsLimit = limits.documents || 999;
    const docsPercentage = limits.documents ? Math.min((docsUsed / docsLimit) * 100, 100) : 0;

    const aiChatsUsed = usage?.aiChatsTotal || 0;
    const aiChatsLimit = limits.aiChatsTotal || limits.aiChatsDaily || 999;
    const aiChatsPercentage = limits.aiChatsTotal || limits.aiChatsDaily
        ? Math.min((aiChatsUsed / aiChatsLimit) * 100, 100)
        : 0;

    if (compact) {
        return (
            <Card className="overflow-hidden">
                <div className={`h-1 bg-gradient-to-r ${tierColor}`} />
                <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${tierColor} flex items-center justify-center`}>
                                <TierIcon className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <p className="font-semibold">{tierInfo.name} Plan</p>
                                    {tier === 'free' && (
                                        <Badge variant="secondary" className="text-xs">Free</Badge>
                                    )}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {casesUsed}/{limits.cases === null ? '∞' : casesLimit} cases • {docsUsed}/{limits.documents === null ? '∞' : docsLimit} docs
                                </p>
                            </div>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => navigate('/pricing')}>
                            {tier === 'free' ? 'Upgrade' : 'Manage'}
                            <ArrowRight className="w-3 h-3 ml-1" />
                        </Button>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                    <Crown className="w-5 h-5 text-primary" />
                    Current Plan
                </CardTitle>
                <CardDescription>
                    Your subscription and usage
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Plan Info */}
                <div className="flex items-center gap-4">
                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${tierColor} flex items-center justify-center`}>
                        <TierIcon className="w-7 h-7 text-white" />
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                            <h3 className="text-xl font-bold">{tierInfo.name}</h3>
                            {tier === 'pro' && (
                                <Badge className="bg-gradient-to-r from-blue-600 to-blue-700 text-white border-0">
                                    Popular
                                </Badge>
                            )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                            {tier === 'free' ? 'Demo / Trial' :
                                tier === 'starter' ? 'Solo Advocate' :
                                    tier === 'pro' ? 'Power User' : 'Law Firm / Chamber'}
                        </p>
                    </div>
                    <Button
                        variant={tier === 'free' ? 'default' : 'outline'}
                        onClick={() => navigate('/pricing')}
                        className={tier === 'free' ? 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800' : ''}
                    >
                        {tier === 'free' ? 'Upgrade Now' : 'Change Plan'}
                    </Button>
                </div>

                {/* Usage Stats */}
                <div className="space-y-4 pt-4 border-t">
                    <h4 className="text-sm font-medium text-muted-foreground">Usage This Period</h4>

                    {/* AI Chats */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                                <MessageSquare className="w-4 h-4 text-muted-foreground" />
                                <span>AI Chat Searches</span>
                            </div>
                            <span className="font-medium">
                                {aiChatsUsed}/{limits.aiChatsTotal === null && limits.aiChatsDaily === null ? '∞' : aiChatsLimit}
                                {limits.aiChatsDaily !== null && <span className="text-muted-foreground text-xs"> / day</span>}
                            </span>
                        </div>
                        {(limits.aiChatsTotal !== null || limits.aiChatsDaily !== null) && (
                            <Progress value={aiChatsPercentage} className="h-2" />
                        )}
                    </div>

                    {/* Cases */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                                <FolderOpen className="w-4 h-4 text-muted-foreground" />
                                <span>Cases</span>
                            </div>
                            <span className="font-medium">
                                {casesUsed}/{limits.cases === null ? '∞' : casesLimit}
                            </span>
                        </div>
                        {limits.cases !== null && (
                            <Progress value={casesPercentage} className="h-2" />
                        )}
                    </div>

                    {/* Documents */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                                <FileText className="w-4 h-4 text-muted-foreground" />
                                <span>Documents</span>
                            </div>
                            <span className="font-medium">
                                {docsUsed}/{limits.documents === null ? '∞' : docsLimit}
                            </span>
                        </div>
                        {limits.documents !== null && (
                            <Progress value={docsPercentage} className="h-2" />
                        )}
                    </div>
                </div>

                {/* Upgrade CTA for free users */}
                {tier === 'free' && (
                    <div className="bg-gradient-to-r from-blue-500/10 to-blue-600/10 rounded-lg p-4 border border-blue-500/20">
                        <p className="text-sm font-medium text-blue-700 dark:text-blue-400 flex items-center gap-2">
                            <ArrowUp className="w-4 h-4" />
                            Upgrade to unlock more features
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                            Get unlimited AI chats, more cases, and priority support with a paid plan.
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
