import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Hearing, HearingStatus } from '@/types';
import { toast } from 'sonner';
import { format } from 'date-fns';

// Transform database row to Hearing type
const transformHearing = (row: any): Hearing => {
  const hearingDate = new Date(row.hearing_date);
  return {
    id: row.id,
    caseId: row.case_id,
    userId: row.user_id,
    date: hearingDate,
    hearingDate: hearingDate,
    time: format(hearingDate, 'hh:mm a'),
    court: row.court,
    judge: '', // Judge is stored in the case, not in hearings table
    purpose: row.purpose,
    notes: row.notes,
    outcome: row.outcome,
    status: row.is_completed ? 'completed' : 'scheduled' as HearingStatus,
    isCompleted: row.is_completed,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
};

export function useHearings() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['hearings', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('hearings')
        .select('*')
        .order('hearing_date', { ascending: true });

      if (error) {
        console.error('Error fetching hearings:', error);
        throw error;
      }

      return (data || []).map(transformHearing);
    },
    enabled: !!user?.id,
  });
}

export function useHearingsForCase(caseId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['hearings', 'case', caseId],
    queryFn: async () => {
      if (!user?.id || !caseId) return [];
      
      const { data, error } = await supabase
        .from('hearings')
        .select('*')
        .eq('case_id', caseId)
        .order('hearing_date', { ascending: true });

      if (error) {
        console.error('Error fetching hearings for case:', error);
        throw error;
      }

      return (data || []).map(transformHearing);
    },
    enabled: !!user?.id && !!caseId,
  });
}

export function useCreateHearing() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (hearingData: Partial<Hearing>) => {
      if (!user?.id) throw new Error('User not authenticated');
      if (!hearingData.caseId) throw new Error('Case ID is required');

      const { data, error } = await supabase
        .from('hearings')
        .insert({
          user_id: user.id,
          case_id: hearingData.caseId,
          hearing_date: hearingData.date?.toISOString() || hearingData.hearingDate?.toISOString(),
          court: hearingData.court,
          purpose: hearingData.purpose,
          notes: hearingData.notes,
          is_completed: hearingData.isCompleted || false,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating hearing:', error);
        throw error;
      }

      return transformHearing(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hearings'] });
      toast.success('Hearing created successfully');
    },
    onError: (error) => {
      toast.error('Failed to create hearing');
      console.error('Create hearing error:', error);
    },
  });
}

export function useUpdateHearing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...hearingData }: Partial<Hearing> & { id: string }) => {
      const updateData: any = {};
      
      if (hearingData.date !== undefined || hearingData.hearingDate !== undefined) {
        updateData.hearing_date = (hearingData.date || hearingData.hearingDate)?.toISOString();
      }
      if (hearingData.court !== undefined) updateData.court = hearingData.court;
      if (hearingData.purpose !== undefined) updateData.purpose = hearingData.purpose;
      if (hearingData.notes !== undefined) updateData.notes = hearingData.notes;
      if (hearingData.outcome !== undefined) updateData.outcome = hearingData.outcome;
      if (hearingData.isCompleted !== undefined) updateData.is_completed = hearingData.isCompleted;

      const { data, error } = await supabase
        .from('hearings')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating hearing:', error);
        throw error;
      }

      return transformHearing(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hearings'] });
      toast.success('Hearing updated successfully');
    },
    onError: (error) => {
      toast.error('Failed to update hearing');
      console.error('Update hearing error:', error);
    },
  });
}

export function useDeleteHearing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (hearingId: string) => {
      const { error } = await supabase
        .from('hearings')
        .delete()
        .eq('id', hearingId);

      if (error) {
        console.error('Error deleting hearing:', error);
        throw error;
      }

      return hearingId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hearings'] });
      toast.success('Hearing deleted successfully');
    },
    onError: (error) => {
      toast.error('Failed to delete hearing');
      console.error('Delete hearing error:', error);
    },
  });
}
