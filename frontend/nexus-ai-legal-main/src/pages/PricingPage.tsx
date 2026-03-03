import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Check,
    X,
    Sparkles,
    Zap,
    Building2,
    Users,
    MessageSquare,
    FileText,
    FolderOpen,
    BookOpen,
    Headphones,
    Crown,
    Loader2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSubscriptionPlans, SubscriptionPlan } from '@/hooks/useSubscriptionPlans';
import SEO from '@/components/SEO';

// UI Configuration for plans (icons, colors, CTAs)
const PLAN_CONFIG: Record<string, { icon: any, color: string, cta: string }> = {
    free: {
        icon: Sparkles,
        color: 'from-gray-500 to-gray-600',
        cta: 'Get Started Free',
    },
    starter: {
        icon: Zap,
        color: 'from-blue-400 to-blue-500',
        cta: 'Start Free Trial',
    },
    pro: {
        icon: Crown,
        color: 'from-blue-600 to-blue-700',
        cta: 'Upgrade to Pro',
    },
    firm: {
        icon: Building2,
        color: 'from-purple-500 to-indigo-600',
        cta: 'Contact Sales',
    },
};

const FEATURE_LABELS = {
    aiChats: { label: 'AI Chat Searches', icon: MessageSquare },
    legalDb: { label: 'Legal Database Access', icon: BookOpen },
    cases: { label: 'Case Management', icon: FolderOpen },
    documents: { label: 'Document Uploads', icon: FileText },
    aiCaseAssist: { label: 'AI Case Assistance', icon: Sparkles },
    teamUsers: { label: 'Team Members', icon: Users },
    prioritySupport: { label: 'Priority Support', icon: Headphones },
};

function PricingCard({
    plan,
    isYearly,
    onSelect
}: {
    plan: SubscriptionPlan;
    isYearly: boolean;
    onSelect: () => void;
}) {
    const config = PLAN_CONFIG[plan.key] || PLAN_CONFIG.free;
    const price = isYearly ? plan.yearly_price : plan.monthly_price;
    const period = isYearly ? '/year' : '/month';

    // Calculate original price for strikethrough (20% higher for paid plans)
    const originalPrice = price > 0 ? Math.round(price * 1.2) : 0;

    const featuresList = [
        plan.features.aiChats,
        plan.features.cases,
        plan.features.documents,
        plan.features.legalDb === 'Full Access' ? 'Full Legal DB Access' : 'Limited Legal DB',
    ];

    if (plan.features.aiCaseAssist) featuresList.push('AI Case Assistance');
    if (plan.features.prioritySupport) featuresList.push('Priority Support');
    if (plan.features.teamUsers !== '1 user') featuresList.push(plan.features.teamUsers);

    return (
        <div className={`relative flex flex-col h-full rounded-2xl border transition-all duration-300 hover:border-blue-500/50 ${plan.is_popular
            ? 'bg-gradient-to-b from-blue-500/10 to-blue-600/5 border-blue-500/30'
            : 'border-white/20'
            }`} style={{ background: 'rgba(255,255,255,0.05)' }}>
            {/* Header with plan name and badge */}
            <div className="p-6 pb-4">
                <div className="flex items-center gap-3 mb-4">
                    <h3 className="text-xl font-semibold" style={{ color: 'white' }}>{plan.name}</h3>
                    {plan.is_popular && (
                        <Badge className="bg-blue-500 text-white border-0 text-xs font-medium">
                            BEST VALUE
                        </Badge>
                    )}
                </div>

                {/* Price section */}
                <div className="mb-2">
                    {originalPrice > 0 && (
                        <span className="line-through text-lg mr-2" style={{ color: 'rgba(255,255,255,0.5)' }}>
                            ₹{originalPrice.toLocaleString()}
                        </span>
                    )}
                    <span className="text-4xl font-bold" style={{ color: 'white' }}>
                        {price === 0 ? '₹0' : `₹${price.toLocaleString()}`}
                    </span>
                    <span className="text-sm ml-1" style={{ color: 'rgba(255,255,255,0.6)' }}>{period}</span>
                </div>

                {/* Subtitle */}
                <p className="text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>{plan.description}</p>
            </div>

            {/* Usage indicator */}
            <div className="px-6 pb-4">
                <div className="flex items-center justify-between px-4 py-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <span className="text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>
                        {plan.features.aiChats === 'Unlimited' ? 'Unlimited chats' : `${plan.features.aiChats}`}
                    </span>
                </div>
            </div>

            {/* CTA Button */}
            <div className="px-6 pb-4">
                <Button
                    onClick={onSelect}
                    className={`w-full h-11 font-medium ${plan.is_popular
                        ? 'bg-blue-500 hover:bg-blue-600 text-white'
                        : plan.key === 'free'
                            ? 'bg-transparent border-2 border-blue-500 text-blue-500 hover:bg-blue-500/10'
                            : 'bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 border border-blue-500/30'
                        }`}
                    variant={plan.is_popular ? 'default' : 'outline'}
                >
                    {config.cta}
                </Button>
            </div>

            {/* Features list */}
            <div className="px-6 pb-6 flex-1">
                <div className="space-y-3">
                    {featuresList.slice(0, 6).map((feature, index) => (
                        <div key={index} className="flex items-start gap-3">
                            <Check className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                            <span className="text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>{feature}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export function PricingPage() {
    const [isYearly, setIsYearly] = useState(false);
    const navigate = useNavigate();
    const { user } = useAuth();
    const { data: plans, isLoading, error } = useSubscriptionPlans();

    const handleSelectPlan = (planKey: string) => {
        if (!user) {
            navigate('/login');
            return;
        }

        if (planKey === 'free') {
            navigate('/dashboard');
        } else if (planKey === 'firm') {
            window.location.href = 'mailto:sales@legalnexus.ai?subject=Firm Plan Inquiry';
        } else {
            console.log('Checkout for plan:', planKey);
            alert(`Checkout for ${planKey} plan coming soon!`);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-black">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-black text-white">
                <p>Failed to load pricing plans. Please try again later.</p>
            </div>
        );
    }

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #0a0a0a 0%, #121212 50%, #0a0a0a 100%)',
            position: 'relative',
            overflow: 'hidden'
        }}>
            <SEO
                title="Pricing Plans"
                description="Choose the perfect plan for your legal practice. Free trial available for all tiers."
                keywords={['Legal Tech Pricing', 'Advocate Software Cost', 'Legal AI Subscription']}
            />
            {/* Header */}
            <div className="container mx-auto px-4 py-16" style={{ position: 'relative', zIndex: 1 }}>
                <div className="text-center max-w-3xl mx-auto mb-12">
                    <Badge variant="outline" className="mb-4" style={{ borderColor: 'rgba(255,255,255,0.3)', color: 'white' }}>
                        <Sparkles className="w-3 h-3 mr-1" />
                        Simple, Transparent Pricing
                    </Badge>
                    <h1 className="text-4xl md:text-5xl font-bold mb-4" style={{ color: 'white' }}>
                        Choose Your{' '}
                        <span className="bg-gradient-to-r from-blue-400 to-blue-500 bg-clip-text text-transparent">
                            Perfect Plan
                        </span>
                    </h1>
                    <p className="text-lg" style={{ color: 'rgba(255,255,255,0.7)' }}>
                        Start free and upgrade as you grow. All plans include our AI-powered legal assistant.
                    </p>
                </div>



                {/* Pricing Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto mb-16">
                    {plans?.map((plan) => (
                        <PricingCard
                            key={plan.key}
                            plan={plan}
                            isYearly={isYearly}
                            onSelect={() => handleSelectPlan(plan.key)}
                        />
                    ))}
                </div>

                {/* Feature Comparison Table */}
                <div className="max-w-5xl mx-auto">
                    <h2 className="text-2xl font-bold text-center mb-8" style={{ color: 'white' }}>Compare All Features</h2>
                    <div className="overflow-x-auto" style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '20px' }}>
                        <table className="w-full border-collapse">
                            <thead>
                                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.2)' }}>
                                    <th className="text-left py-4 px-4" style={{ color: 'rgba(255,255,255,0.9)' }}>Feature</th>
                                    {plans?.map((plan) => (
                                        <th key={plan.name} className="text-center py-4 px-4" style={{ color: 'rgba(255,255,255,0.9)' }}>
                                            <span className={plan.is_popular ? 'text-blue-500 font-bold' : ''}>
                                                {plan.name}
                                            </span>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(FEATURE_LABELS).map(([featureKey, { label, icon: Icon }]) => (
                                    <tr key={featureKey} style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                        <td className="py-4 px-4">
                                            <div className="flex items-center gap-2">
                                                <Icon className="w-4 h-4" style={{ color: 'rgba(255,255,255,0.6)' }} />
                                                <span style={{ color: 'rgba(255,255,255,0.8)' }}>{label}</span>
                                            </div>
                                        </td>
                                        {plans?.map((plan) => {
                                            const value = plan.features[featureKey];
                                            return (
                                                <td key={plan.name} className="text-center py-4 px-4">
                                                    {typeof value === 'boolean' ? (
                                                        value ? (
                                                            <Check className="w-5 h-5 text-blue-500 mx-auto" />
                                                        ) : (
                                                            <X className="w-5 h-5 text-muted-foreground/30 mx-auto" />
                                                        )
                                                    ) : (
                                                        <span className="text-sm" style={{ color: 'rgba(255,255,255,0.8)' }}>{value}</span>
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* FAQ or Trust Section */}
                <div className="text-center mt-16">
                    <p className="mb-4" style={{ color: 'rgba(255,255,255,0.6)' }}>
                        Questions? Contact us at{' '}
                        <a href="mailto:support@legalnexus.ai" className="hover:underline" style={{ color: '#60a5fa' }}>
                            support@legalnexus.ai
                        </a>
                    </p>
                    <div className="flex items-center justify-center gap-6 text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>
                        <span>✓ 7-day money-back guarantee</span>
                        <span>✓ Cancel anytime</span>
                        <span>✓ Secure payment</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
