import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';

// Subscription tier configuration
export const SUBSCRIPTION_TIERS = {
    free: {
        name: 'Free',
        limits: {
            aiChatsTotal: 5, // lifetime
            aiChatsDaily: null,
            cases: 1,
            documents: 5,
            legalDbAccess: 'none',
            aiCaseAssist: false,
            teamUsers: 1,
            prioritySupport: false,
        },
    },
    starter: {
        name: 'Starter',
        limits: {
            aiChatsTotal: null,
            aiChatsDaily: 5,
            cases: 10,
            documents: 20,
            legalDbAccess: 'full',
            aiCaseAssist: true,
            teamUsers: 1,
            prioritySupport: false,
        },
    },
    pro: {
        name: 'Pro',
        limits: {
            aiChatsTotal: null,
            aiChatsDaily: null, // unlimited
            cases: 100,
            documents: 100,
            legalDbAccess: 'full',
            aiCaseAssist: true,
            teamUsers: 1,
            prioritySupport: true,
        },
    },
    firm: {
        name: 'Firm',
        limits: {
            aiChatsTotal: null,
            aiChatsDaily: null, // unlimited
            cases: null, // unlimited
            documents: 500,
            legalDbAccess: 'full',
            aiCaseAssist: true,
            teamUsers: null, // multiple
            prioritySupport: true,
        },
    },
} as const;

export type SubscriptionTier = keyof typeof SUBSCRIPTION_TIERS;

export interface UserUsage {
    aiChatsToday: number;
    aiChatsTotal: number;
    casesCount: number;
    documentsCount: number;
}

export interface SubscriptionInfo {
    tier: SubscriptionTier;
    expiresAt: string | null;
    isActive: boolean;
}

// Hook to get user's current subscription
export function useSubscription() {
    const { user } = useAuth();

    return useQuery({
        queryKey: ['subscription', user?.id],
        queryFn: async (): Promise<SubscriptionInfo> => {
            if (!user?.id) {
                return { tier: 'free', expiresAt: null, isActive: true };
            }

            const { data: profile } = await supabase
                .from('profiles')
                .select('subscription_tier')
                .eq('user_id', user.id)
                .single();
            const tier = (profile?.subscription_tier as SubscriptionTier) || 'free';

            return {
                tier,
                expiresAt: null,
                isActive: true,
            };
        },
        enabled: !!user?.id,
        staleTime: 1000 * 60 * 5, // 5 minutes
    });
}

// Hook to get user's current usage stats
export function useUsageStats() {
    const { user } = useAuth();

    return useQuery({
        queryKey: ['usage', user?.id],
        queryFn: async (): Promise<UserUsage> => {
            if (!user?.id) {
                return { aiChatsToday: 0, aiChatsTotal: 0, casesCount: 0, documentsCount: 0 };
            }

            const today = new Date().toISOString().split('T')[0];

            // Get case count
            const { count: casesCount } = await supabase
                .from('cases')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', user.id);

            // Get document count
            const { count: documentsCount } = await supabase
                .from('documents')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', user.id);

            // Get AI chat count from logs (persistent usage tracking)
            const { count: aiChatsTotal } = await supabase
                .from('ai_chat_logs')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', user.id);

            const { count: aiChatsToday } = await supabase
                .from('ai_chat_logs')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', user.id)
                .gte('created_at', today);

            return {
                aiChatsToday: aiChatsToday || 0,
                aiChatsTotal: aiChatsTotal || 0,
                casesCount: casesCount || 0,
                documentsCount: documentsCount || 0,
            };
        },
        enabled: !!user?.id,
        staleTime: 1000 * 60, // 1 minute
    });
}

// Hook to check if user can perform an action
export function useCanPerformAction() {
    const { data: subscription } = useSubscription();
    const { data: usage } = useUsageStats();

    const tier = subscription?.tier || 'free';
    const limits = SUBSCRIPTION_TIERS[tier].limits;

    return {
        canSendAIChat: () => {
            if (!usage) return false;

            // Check lifetime limit (for free tier)
            if (limits.aiChatsTotal !== null && usage.aiChatsTotal >= limits.aiChatsTotal) {
                return false;
            }

            // Check daily limit (for starter tier)
            if (limits.aiChatsDaily !== null && usage.aiChatsToday >= limits.aiChatsDaily) {
                return false;
            }

            return true;
        },

        canCreateCase: () => {
            if (!usage) return false;
            if (limits.cases === null) return true; // unlimited
            return usage.casesCount < limits.cases;
        },

        canUploadDocument: () => {
            if (!usage) return false;
            if (limits.documents === null) return true; // unlimited
            return usage.documentsCount < limits.documents;
        },

        hasFullLegalDbAccess: () => {
            return limits.legalDbAccess === 'full';
        },

        hasAICaseAssist: () => {
            return limits.aiCaseAssist;
        },

        getCurrentTier: () => tier,
        getLimits: () => limits,
        getUsage: () => usage,
    };
}

// Hook to track AI chat usage (call after each AI message)
export function useTrackAIChatUsage() {
    const queryClient = useQueryClient();
    const { user } = useAuth();

    return useMutation({
        mutationFn: async ({ query, response, model }: { query: string; response: string; model?: string }) => {
            if (!user?.id) return;

            // Insert into ai_chat_logs for persistent usage tracking and analytics
            const { error } = await supabase.from('ai_chat_logs').insert({
                user_id: user.id,
                query,
                response,
                model_used: model || 'gpt-4o',
            });

            if (error) {
                console.error('Failed to log AI chat usage:', error);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['usage', user?.id] });
        },
    });
}
