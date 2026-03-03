import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Crown, Zap, ArrowRight } from 'lucide-react';
import { SubscriptionTier, SUBSCRIPTION_TIERS } from '@/hooks/useSubscription';

interface UpgradePromptProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    feature: 'ai_chat' | 'cases' | 'documents' | 'legal_db' | 'ai_case_assist';
    currentTier: SubscriptionTier;
}

const FEATURE_MESSAGES = {
    ai_chat: {
        title: 'AI Chat Limit Reached',
        description: "You've used all your AI chat queries.",
        freeMessage: 'Free accounts get 5 AI chats total. Upgrade for more!',
        starterMessage: "You've used your 5 daily chats. Upgrade for unlimited!",
    },
    cases: {
        title: 'Case Limit Reached',
        description: "You've reached the maximum number of cases for your plan.",
        freeMessage: 'Free accounts can manage 1 case. Upgrade to manage more!',
        starterMessage: "You've reached 10 cases. Upgrade to Pro for up to 1,000!",
    },
    documents: {
        title: 'Document Limit Reached',
        description: "You've reached the maximum number of document uploads.",
        freeMessage: 'Free accounts can upload 5 documents. Upgrade for more!',
        starterMessage: "You've reached 20 documents. Upgrade for more storage!",
    },
    legal_db: {
        title: 'Full Access Required',
        description: 'This feature requires full legal database access.',
        freeMessage: 'Upgrade to Starter or higher for full legal database access.',
        starterMessage: '',
    },
    ai_case_assist: {
        title: 'AI Case Assistance Required',
        description: 'This feature requires a paid subscription.',
        freeMessage: 'Upgrade to Starter or higher for AI-powered case assistance.',
        starterMessage: '',
    },
};

const UPGRADE_OPTIONS: Record<SubscriptionTier, { recommended: SubscriptionTier; name: string; price: number }[]> = {
    free: [
        { recommended: 'starter', name: 'Starter', price: 499 },
        { recommended: 'pro', name: 'Pro', price: 1499 },
    ],
    starter: [
        { recommended: 'pro', name: 'Pro', price: 1499 },
        { recommended: 'firm', name: 'Firm', price: 4999 },
    ],
    pro: [
        { recommended: 'firm', name: 'Firm', price: 4999 },
    ],
    firm: [],
};

export function UpgradePrompt({ open, onOpenChange, feature, currentTier }: UpgradePromptProps) {
    const navigate = useNavigate();
    const featureInfo = FEATURE_MESSAGES[feature];
    const upgradeOptions = UPGRADE_OPTIONS[currentTier];

    const getMessage = () => {
        if (currentTier === 'free') return featureInfo.freeMessage;
        if (currentTier === 'starter') return featureInfo.starterMessage;
        return '';
    };

    const handleUpgrade = () => {
        onOpenChange(false);
        navigate('/pricing');
    };

    if (upgradeOptions.length === 0) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                            <Crown className="w-5 h-5 text-white" />
                        </div>
                        <Badge variant="outline" className="text-xs">
                            {SUBSCRIPTION_TIERS[currentTier].name} Plan
                        </Badge>
                    </div>
                    <DialogTitle>{featureInfo.title}</DialogTitle>
                    <DialogDescription className="space-y-2">
                        <p>{featureInfo.description}</p>
                        <p className="text-foreground font-medium">{getMessage()}</p>
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-3 py-4">
                    {upgradeOptions.map((option) => (
                        <div
                            key={option.recommended}
                            className="flex items-center justify-between p-4 border rounded-lg hover:border-primary/50 transition-colors cursor-pointer"
                            onClick={handleUpgrade}
                        >
                            <div className="flex items-center gap-3">
                                {option.recommended === 'pro' ? (
                                    <Sparkles className="w-5 h-5 text-blue-500" />
                                ) : (
                                    <Zap className="w-5 h-5 text-primary" />
                                )}
                                <div>
                                    <p className="font-medium">{option.name}</p>
                                    <p className="text-sm text-muted-foreground">
                                        ₹{option.price.toLocaleString()}/month
                                    </p>
                                </div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-muted-foreground" />
                        </div>
                    ))}
                </div>

                <DialogFooter className="flex-col sm:flex-row gap-2">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Maybe Later
                    </Button>
                    <Button onClick={handleUpgrade} className="bg-gradient-to-r from-blue-500 to-blue-600">
                        <Crown className="w-4 h-4 mr-2" />
                        View All Plans
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
