import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Case, CaseStatus, CaseType } from '@/types';
import { toast } from 'sonner';

// Transform database row to Case type
const transformCase = (row: any): Case => ({
  id: row.id,
  userId: row.user_id,
  caseNumber: row.case_number,
  title: row.title,
  description: row.description,
  clientName: row.client_name,
  clientEmail: row.client_email,
  clientPhone: row.client_phone,
  court: row.court,
  judge: row.judge,
  caseType: row.case_type as CaseType,
  status: row.status as CaseStatus,
  applicableSections: row.applicable_sections,
  filingDate: row.filing_date ? new Date(row.filing_date) : undefined,
  nextHearingDate: row.next_hearing_date ? new Date(row.next_hearing_date) : undefined,
  notes: row.notes,
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
});

export function useCases() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['cases', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('cases')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('Error fetching cases:', error);
        throw error;
      }

      return (data || []).map(transformCase);
    },
    enabled: !!user?.id,
  });
}

export function useCase(caseId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['case', caseId],
    queryFn: async () => {
      if (!user?.id || !caseId) return null;

      const { data, error } = await supabase
        .from('cases')
        .select('*')
        .eq('id', caseId)
        .single();

      if (error) {
        console.error('Error fetching case:', error);
        throw error;
      }

      return transformCase(data);
    },
    enabled: !!user?.id && !!caseId,
  });
}

export function useCreateCase() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (caseData: Partial<Case>) => {
      if (!user?.id) throw new Error('User not authenticated');

      const insertData = {
        user_id: user.id,
        case_number: caseData.caseNumber!,
        title: caseData.title!,
        description: caseData.description ?? null,
        client_name: caseData.clientName!,
        client_email: caseData.clientEmail ?? null,
        client_phone: caseData.clientPhone ?? null,
        court: caseData.court!,
        judge: caseData.judge ?? null,
        case_type: (caseData.caseType || 'civil') as 'civil' | 'criminal' | 'family' | 'corporate' | 'constitutional' | 'taxation' | 'labor' | 'property' | 'other',
        status: (caseData.status || 'pending') as 'active' | 'pending' | 'closed' | 'archived',
        applicable_sections: caseData.applicableSections ?? null,
        filing_date: caseData.filingDate ? caseData.filingDate.toISOString().split('T')[0] : null,
        next_hearing_date: caseData.nextHearingDate ? caseData.nextHearingDate.toISOString().split('T')[0] : null,
        notes: typeof caseData.notes === 'string' ? caseData.notes : null,
      };

      const { data, error } = await supabase
        .from('cases')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error('Error creating case:', error);
        throw error;
      }

      // Create notification for new case
      const { error: alertError } = await supabase
        .from('alerts')
        .insert({
          user_id: user.id,
          case_id: data.id,
          title: 'Case Created',
          message: `Case ${data.case_number}: ${data.title} has been successfully registered.`,
          priority: 'medium',
          is_read: false,
        });

      if (alertError) {
        console.error('Error creating case alert:', alertError);
      }

      return transformCase(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      queryClient.invalidateQueries({ queryKey: ['usage'] }); // Update usage count for subscription limits
      toast.success('Case created successfully');
    },
    onError: (error) => {
      toast.error('Failed to create case');
      console.error('Create case error:', error);
    },
  });
}

export function useUpdateCase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...caseData }: Partial<Case> & { id: string }) => {
      const updateData: any = {};

      if (caseData.caseNumber !== undefined) updateData.case_number = caseData.caseNumber;
      if (caseData.title !== undefined) updateData.title = caseData.title;
      if (caseData.description !== undefined) updateData.description = caseData.description;
      if (caseData.clientName !== undefined) updateData.client_name = caseData.clientName;
      if (caseData.clientEmail !== undefined) updateData.client_email = caseData.clientEmail;
      if (caseData.clientPhone !== undefined) updateData.client_phone = caseData.clientPhone;
      if (caseData.court !== undefined) updateData.court = caseData.court;
      if (caseData.judge !== undefined) updateData.judge = caseData.judge;
      if (caseData.caseType !== undefined) updateData.case_type = caseData.caseType;
      if (caseData.status !== undefined) updateData.status = caseData.status;
      if (caseData.applicableSections !== undefined) updateData.applicable_sections = caseData.applicableSections;
      if (caseData.filingDate !== undefined) updateData.filing_date = caseData.filingDate?.toISOString().split('T')[0];
      if (caseData.nextHearingDate !== undefined) updateData.next_hearing_date = caseData.nextHearingDate?.toISOString().split('T')[0];
      if (caseData.notes !== undefined && typeof caseData.notes === 'string') updateData.notes = caseData.notes;

      const { data, error } = await supabase
        .from('cases')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating case:', error);
        throw error;
      }

      return transformCase(data);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      queryClient.invalidateQueries({ queryKey: ['case', data.id] });
      toast.success('Case updated successfully');
    },
    onError: (error) => {
      toast.error('Failed to update case');
      console.error('Update case error:', error);
    },
  });
}

export function useDeleteCase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (caseId: string) => {
      const { error } = await supabase
        .from('cases')
        .delete()
        .eq('id', caseId);

      if (error) {
        console.error('Error deleting case:', error);
        throw error;
      }

      return caseId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      toast.success('Case deleted successfully');
    },
    onError: (error) => {
      toast.error('Failed to delete case');
      console.error('Delete case error:', error);
    },
  });
}
