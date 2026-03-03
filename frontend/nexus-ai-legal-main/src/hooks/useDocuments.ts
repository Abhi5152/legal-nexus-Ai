import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Document } from '@/types';
import { toast } from 'sonner';

// Transform database row to Document type
const transformDocument = (row: any): Document => ({
  id: row.id,
  userId: row.user_id,
  caseId: row.case_id,
  name: row.name,
  filePath: row.file_path,
  fileType: row.file_type,
  type: row.file_type,
  fileSize: row.file_size,
  size: row.file_size || 0,
  tags: row.tags || [],
  version: row.version,
  description: row.description,
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
  uploadedAt: new Date(row.created_at),
});

export function useDocuments() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['documents', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching documents:', error);
        throw error;
      }

      return (data || []).map(transformDocument);
    },
    enabled: !!user?.id,
  });
}

export function useDocumentsForCase(caseId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['documents', 'case', caseId],
    queryFn: async () => {
      if (!user?.id || !caseId) return [];

      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('case_id', caseId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching documents for case:', error);
        throw error;
      }

      return (data || []).map(transformDocument);
    },
    enabled: !!user?.id && !!caseId,
  });
}

export function useUploadDocument() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ file, caseId, tags, description }: {
      file: File;
      caseId?: string;
      tags?: string[];
      description?: string;
    }) => {
      if (!user?.id) throw new Error('User not authenticated');

      // Upload file to storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}_${file.name}`;

      const { error: uploadError } = await supabase.storage
        .from('legal-documents')
        .upload(fileName, file);

      if (uploadError) {
        console.error('Error uploading file:', uploadError);
        throw uploadError;
      }

      // Create document record
      const { data, error } = await supabase
        .from('documents')
        .insert({
          user_id: user.id,
          case_id: caseId || null,
          name: file.name,
          file_path: fileName,
          file_type: file.type,
          file_size: file.size,
          tags: tags || [],
          description: description,
          version: 1,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating document record:', error);
        throw error;
      }

      // Create notification for new document
      const { error: alertError } = await supabase
        .from('alerts')
        .insert({
          user_id: user.id,
          case_id: caseId || null,
          title: 'Document Uploaded',
          message: `${file.name} has been successfully uploaded.`,
          priority: 'low',
          is_read: false,
        });

      if (alertError) {
        console.error('Error creating document alert:', alertError);
      }

      return transformDocument(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['usage'] }); // Update usage count for subscription limits
      toast.success('Document uploaded successfully');
    },
    onError: (error) => {
      toast.error('Failed to upload document');
      console.error('Upload document error:', error);
    },
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (document: Document) => {
      // Delete from storage
      if (document.filePath) {
        const { error: storageError } = await supabase.storage
          .from('legal-documents')
          .remove([document.filePath]);

        if (storageError) {
          console.error('Error deleting file from storage:', storageError);
          // Continue to delete the record even if storage delete fails
        }
      }

      // Delete record
      const { error } = await supabase
        .from('documents')
        .delete()
        .eq('id', document.id);

      if (error) {
        console.error('Error deleting document:', error);
        throw error;
      }

      return document.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast.success('Document deleted successfully');
    },
    onError: (error) => {
      toast.error('Failed to delete document');
      console.error('Delete document error:', error);
    },
  });
}

export function useGetDocumentUrl() {
  return useMutation({
    mutationFn: async (filePath: string) => {
      const { data, error } = await supabase.storage
        .from('legal-documents')
        .createSignedUrl(filePath, 3600); // 1 hour expiry

      if (error) {
        console.error('Error getting document URL:', error);
        throw error;
      }

      return data.signedUrl;
    },
  });
}
