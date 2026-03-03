import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { AlertTriangle, Loader2, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';

interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SQL_SCRIPT = `create or replace function delete_user()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function delete_user from public;
grant execute on function delete_user to authenticated;`;

export function DeleteAccountDialog({ open, onOpenChange }: DeleteAccountDialogProps) {
  const [confirmText, setConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showSql, setShowSql] = useState(false);
  const [copied, setCopied] = useState(false);
  const { logout } = useAuth();

  const handleDelete = async () => {
    if (confirmText !== 'DELETE') return;

    setIsDeleting(true);
    try {
      // Call the server-side function to delete the user from auth.users
      const { error } = await supabase.rpc('delete_user' as any);

      if (error) {
        throw error;
      }

      // Sign out after deletion (although the session should be invalid anyway)
      await logout();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error during account deletion:', error);

      // Check if the error is likely due to missing function
      if (
        (error.message?.includes('function') && error.message?.includes('does not exist')) ||
        error.message?.includes('Could not find the function') ||
        error.message?.includes('schema cache')
      ) {
        toast.error('Setup Required: Please run the provided SQL script in Supabase.');
        setShowSql(true);
      } else {
        toast.error(error.message || 'Failed to delete account. Please try again.');
        setShowSql(false);
      }

      setIsDeleting(false);
    }
  };

  const handleClose = () => {
    setConfirmText('');
    setShowSql(false);
    onOpenChange(false);
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SQL_SCRIPT);
    setCopied(true);
    toast.success('SQL script copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Delete Account
          </DialogTitle>
          <DialogDescription>
            {showSql
              ? "Database setup required. Please run this SQL script in your Supabase Dashboard's SQL Editor."
              : "This action cannot be undone. This will permanently delete your account and remove all your data from our servers."
            }
          </DialogDescription>
        </DialogHeader>

        {showSql ? (
          <div className="space-y-4">
            <div className="rounded-lg bg-muted p-4 relative group">
              <Button
                size="icon"
                variant="ghost"
                className="absolute right-2 top-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={handleCopySql}
              >
                {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
              <pre className="text-xs font-mono overflow-auto max-h-[200px] whitespace-pre-wrap">
                {SQL_SCRIPT}
              </pre>
            </div>
            <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 p-3 rounded-md border border-amber-200">
              <AlertTriangle className="h-4 w-4 flex-shrink-0" />
              <p>After running this script in Supabase, try deleting again.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-4">
              <p className="text-sm text-destructive font-medium mb-2">
                You will lose access to:
              </p>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• All your cases and case history</li>
                <li>• All uploaded documents</li>
                <li>• Hearing schedules and reminders</li>
                <li>• AI chat history and conversations</li>
              </ul>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-delete">
                Type <span className="font-bold text-destructive">DELETE</span> to confirm
              </Label>
              <Input
                id="confirm-delete"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="border-destructive/30 focus-visible:ring-destructive"
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          {!showSql ? (
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={confirmText !== 'DELETE' || isDeleting}
            >
              {isDeleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete Account
            </Button>
          ) : (
            <Button
              variant="default"
              onClick={() => {
                setShowSql(false);
                handleDelete(); // Retry immediately or let user reset? Retry might loop if they didn't run it.
                // Better to just let them close or retry manually.
                // Actually, let's just show a "Retry" button that resets the specific error state but keeps 'DELETE' text
              }}
            >
              Retry Deletion
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
