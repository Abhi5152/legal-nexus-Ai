import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Alert, AlertPriority } from '@/types';
import { toast } from 'sonner';

// Transform database row to Alert type
const transformAlert = (row: any): Alert => ({
  id: row.id,
  userId: row.user_id,
  caseId: row.case_id,
  title: row.title,
  message: row.message,
  priority: row.priority as AlertPriority,
  isRead: row.is_read,
  dueDate: row.due_date ? new Date(row.due_date) : undefined,
  date: row.due_date ? new Date(row.due_date) : new Date(row.created_at),
  createdAt: new Date(row.created_at),
});

export function useAlerts() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['alerts', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('alerts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching alerts:', error);
        throw error;
      }

      return (data || []).map(transformAlert);
    },
    enabled: !!user?.id,
  });
}

export function useCreateAlert() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (alertData: Partial<Alert>) => {
      if (!user?.id) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('alerts')
        .insert({
          user_id: user.id,
          case_id: alertData.caseId,
          title: alertData.title,
          message: alertData.message,
          priority: alertData.priority || 'medium',
          is_read: alertData.isRead || false,
          due_date: alertData.dueDate?.toISOString() || alertData.date?.toISOString(),
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating alert:', error);
        throw error;
      }

      return transformAlert(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      toast.success('Alert created successfully');
    },
    onError: (error) => {
      toast.error('Failed to create alert');
      console.error('Create alert error:', error);
    },
  });
}

export function useMarkAlertRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (alertId: string) => {
      const { error } = await supabase
        .from('alerts')
        .update({ is_read: true })
        .eq('id', alertId);

      if (error) {
        console.error('Error marking alert as read:', error);
        throw error;
      }

      return alertId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
  });
}

export function useDeleteAlert() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (alertId: string) => {
      const { error } = await supabase
        .from('alerts')
        .delete()
        .eq('id', alertId);

      if (error) {
        console.error('Error deleting alert:', error);
        throw error;
      }

      return alertId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      toast.success('Alert deleted successfully');
    },
    onError: (error) => {
      toast.error('Failed to delete alert');
      console.error('Delete alert error:', error);
    },
  });
}
