import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface SubscriptionPlan {
    id: string;
    key: string;
    name: string;
    description: string | null;
    monthly_price: number;
    yearly_price: number;
    features: {
        aiChats: string;
        legalDb: string;
        cases: string;
        documents: string;
        aiCaseAssist: boolean;
        teamUsers: string;
        prioritySupport: boolean;
        [key: string]: string | boolean | number;
    };
    is_popular: boolean;
    created_at: string;
}

export function useSubscriptionPlans() {
    return useQuery({
        queryKey: ['subscription-plans'],
        queryFn: async (): Promise<SubscriptionPlan[]> => {
            const { data, error } = await supabase
                .from('subscription_plans')
                .select('*')
                .order('monthly_price', { ascending: true });

            if (error) {
                throw new Error(`Failed to fetch subscription plans: ${error.message}`);
            }

            return (data || []) as SubscriptionPlan[];
        },
        staleTime: 1000 * 60 * 30, // 30 minutes — plans rarely change
    });
}
