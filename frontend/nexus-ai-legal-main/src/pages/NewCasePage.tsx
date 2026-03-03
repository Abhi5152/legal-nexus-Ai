import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateCase } from '@/hooks/useCases';
import { useCanPerformAction, useSubscription } from '@/hooks/useSubscription';
import { UpgradePrompt } from '@/components/UpgradePrompt';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Save, Lock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const caseFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  caseNumber: z.string().min(1, 'Case number is required'),
  clientName: z.string().min(1, 'Client name is required'),
  clientEmail: z.string().email().optional().or(z.literal('')),
  clientPhone: z.string().optional(),
  court: z.string().min(1, 'Court is required'),
  judge: z.string().optional(),
  caseType: z.enum(['civil', 'criminal', 'family', 'corporate', 'constitutional', 'taxation', 'labor', 'property', 'other']),
  status: z.enum(['active', 'pending', 'closed', 'archived']),
  description: z.string().optional(),
  filingDate: z.string().optional(),
  nextHearingDate: z.string().optional(),
  notes: z.string().optional(),
});

type CaseFormValues = z.infer<typeof caseFormSchema>;

export function NewCasePage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const createCase = useCreateCase();
  const { canCreateCase, getLimits, getUsage } = useCanPerformAction();
  const { data: subscription } = useSubscription();
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);

  const currentTier = subscription?.tier || 'free';
  const limits = getLimits();
  const usage = getUsage();
  const canCreate = canCreateCase();

  const form = useForm<CaseFormValues>({
    resolver: zodResolver(caseFormSchema),
    defaultValues: {
      title: '',
      caseNumber: '',
      clientName: '',
      clientEmail: '',
      clientPhone: '',
      court: '',
      judge: '',
      caseType: 'civil',
      status: 'active',
      description: '',
      filingDate: '',
      nextHearingDate: '',
      notes: '',
    },
  });

  const onSubmit = async (data: CaseFormValues) => {
    // Check subscription limit before allowing case creation
    if (!canCreate) {
      setShowUpgradePrompt(true);
      return;
    }

    try {
      await createCase.mutateAsync({
        title: data.title,
        caseNumber: data.caseNumber,
        clientName: data.clientName,
        clientEmail: data.clientEmail || undefined,
        clientPhone: data.clientPhone || undefined,
        court: data.court,
        judge: data.judge || undefined,
        caseType: data.caseType,
        status: data.status,
        description: data.description || undefined,
        filingDate: data.filingDate ? new Date(data.filingDate) : undefined,
        nextHearingDate: data.nextHearingDate ? new Date(data.nextHearingDate) : undefined,
        notes: data.notes || undefined,
      });
      toast({
        title: 'Case Created',
        description: 'Your new case has been created successfully.',
      });
      navigate('/cases');
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create case. Please try again.',
        variant: 'destructive',
      });
    }
  };



  return (
    <div className="space-y-6">
      {/* Upgrade Prompt Dialog */}
      <UpgradePrompt
        open={showUpgradePrompt}
        onOpenChange={setShowUpgradePrompt}
        feature="cases"
        currentTier={currentTier}
      />

      {/* Limit Reached Warning */}
      {!canCreate && (
        <Alert variant="destructive" className="border-orange-500 bg-orange-500/10">
          <Lock className="h-4 w-4" />
          <AlertTitle>Case Limit Reached</AlertTitle>
          <AlertDescription>
            You've reached the maximum of {limits.cases} case{limits.cases === 1 ? '' : 's'} for your {currentTier} plan.
            {' '}<span className="underline cursor-pointer hover:text-orange-400" onClick={() => setShowUpgradePrompt(true)}>Upgrade your plan</span> to create more cases.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/cases')}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            New Case
          </h1>

          <p className="text-muted-foreground">
            Create a new legal case
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Case Title *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Smith vs. Johnson" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="caseNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Case Number *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., CIV/2024/001" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="caseType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Case Type *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="civil">Civil</SelectItem>
                            <SelectItem value="criminal">Criminal</SelectItem>
                            <SelectItem value="family">Family</SelectItem>
                            <SelectItem value="corporate">Corporate</SelectItem>
                            <SelectItem value="constitutional">Constitutional</SelectItem>
                            <SelectItem value="taxation">Taxation</SelectItem>
                            <SelectItem value="labor">Labor</SelectItem>
                            <SelectItem value="property">Property</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="closed">Closed</SelectItem>
                            <SelectItem value="archived">Archived</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Brief description of the case..."
                          className="min-h-[100px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Client Information */}
            <Card>
              <CardHeader>
                <CardTitle>Client Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="clientName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Client Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Full name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="clientEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Client Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="client@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="clientPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Client Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="+91 98765 43210" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Court Information */}
            <Card>
              <CardHeader>
                <CardTitle>Court Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="court"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Court *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Delhi High Court" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="judge"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Presiding Judge</FormLabel>
                      <FormControl>
                        <Input placeholder="Hon'ble Justice..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Dates */}
            <Card>
              <CardHeader>
                <CardTitle>Important Dates</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="filingDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Filing Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="nextHearingDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Next Hearing Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Additional notes..."
                          className="min-h-[80px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" onClick={() => navigate('/cases')}>
              Cancel
            </Button>
            <Button type="submit" variant="gold" disabled={createCase.isPending}>
              <Save className="w-4 h-4 mr-2" />
              {createCase.isPending ? 'Creating...' : 'Create Case'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
