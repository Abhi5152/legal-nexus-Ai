import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/context/AuthContext';
import { Badge } from '@/components/ui/badge';
import { useUpdateProfile, useUserPreferences, useUpdatePreferences, useExportData } from '@/hooks/useProfile';
import { ChangePasswordDialog } from '@/components/settings/ChangePasswordDialog';
import { DeleteAccountDialog } from '@/components/settings/DeleteAccountDialog';
import { CurrentPlanCard } from '@/components/CurrentPlanCard';
import {
  User,
  Bell,
  Shield,
  Lock,
  Mail,
  Smartphone,
  Building,
  Save,
  Loader2,
  Download,
} from 'lucide-react';

export function SettingsPage() {
  const { user } = useAuth();

  // Profile form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [barNumber, setBarNumber] = useState('');
  const [firmName, setFirmName] = useState('');

  // Dialog states
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Hooks
  const updateProfile = useUpdateProfile();
  const { data: preferences, isLoading: preferencesLoading } = useUserPreferences();
  const updatePreferences = useUpdatePreferences();
  const exportData = useExportData();

  // Initialize form with user data
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setBarNumber(user.barCouncilNumber || '');
      setFirmName(user.firmName || '');
    }
  }, [user]);

  const handleSaveProfile = async () => {
    if (!name.trim()) return;

    await updateProfile.mutateAsync({
      name: name.trim(),
      email: email.trim(),
      bar_council_number: barNumber.trim() || undefined,
      firm_name: firmName.trim() || undefined,
    });
  };

  const handleTogglePreference = async (key: keyof typeof preferences, value: boolean) => {
    await updatePreferences.mutateAsync({ [key]: value });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">
          Settings
        </h1>
        <p className="text-muted-foreground">
          Manage your account and preferences
        </p>
      </div>

      {/* Profile Section */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            Profile Information
          </CardTitle>
          <CardDescription>
            Update your personal and professional details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="barNumber">Bar Council Number</Label>
              <div className="flex gap-2">
                <Input
                  id="barNumber"
                  value={barNumber}
                  onChange={(e) => setBarNumber(e.target.value)}
                  placeholder="Enter bar number"
                />
                {barNumber && (
                  <Badge variant="outline" className="flex-shrink-0 bg-success/10 text-success border-success/30">
                    Verified
                  </Badge>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="firmName">Firm Name</Label>
              <Input
                id="firmName"
                value={firmName}
                onChange={(e) => setFirmName(e.target.value)}
                placeholder="Enter firm name"
              />
            </div>
          </div>
          <Button
            variant="gold"
            onClick={handleSaveProfile}
            disabled={updateProfile.isPending || !name.trim()}
          >
            {updateProfile.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Changes
          </Button>
        </CardContent>
      </Card>

      {/* Current Plan */}
      <CurrentPlanCard />

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            Notifications
          </CardTitle>
          <CardDescription>
            Configure how you receive alerts and reminders
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {preferencesLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-sm">Email Notifications</p>
                    <p className="text-xs text-muted-foreground">
                      Receive hearing reminders and case updates via email
                    </p>
                  </div>
                </div>
                <Switch
                  checked={preferences?.email_notifications ?? true}
                  onCheckedChange={(checked) => handleTogglePreference('email_notifications', checked)}
                  disabled={updatePreferences.isPending}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Smartphone className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-sm">SMS Alerts</p>
                    <p className="text-xs text-muted-foreground">
                      Get urgent hearing reminders via SMS
                    </p>
                  </div>
                </div>
                <Switch
                  checked={preferences?.sms_alerts ?? false}
                  onCheckedChange={(checked) => handleTogglePreference('sms_alerts', checked)}
                  disabled={updatePreferences.isPending}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bell className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-sm">Deadline Reminders</p>
                    <p className="text-xs text-muted-foreground">
                      Notify me 24 hours before filing deadlines
                    </p>
                  </div>
                </div>
                <Switch
                  checked={preferences?.deadline_reminders ?? true}
                  onCheckedChange={(checked) => handleTogglePreference('deadline_reminders', checked)}
                  disabled={updatePreferences.isPending}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Security */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Security
          </CardTitle>
          <CardDescription>
            Manage your account security settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Lock className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="font-medium text-sm">Two-Factor Authentication</p>
                  <p className="text-xs text-muted-foreground">
                    Add an extra layer of security to your account
                  </p>
                </div>
              </div>
              <Badge variant="outline" className="text-muted-foreground">Coming Soon</Badge>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Change Password</p>
                <p className="text-xs text-muted-foreground">
                  Update your password regularly for security
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPasswordDialog(true)}
              >
                Change
              </Button>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Active Sessions</p>
                <p className="text-xs text-muted-foreground">
                  Manage devices where you're logged in
                </p>
              </div>
              <Badge variant="outline" className="text-muted-foreground">Coming Soon</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Privacy */}
      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2 text-destructive">
            <Building className="w-5 h-5" />
            Data & Privacy
          </CardTitle>
          <CardDescription>
            Manage your data and privacy settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">Export All Data</p>
              <p className="text-xs text-muted-foreground">
                Download all your cases and documents
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportData.mutate()}
              disabled={exportData.isPending}
            >
              {exportData.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Export
            </Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm text-destructive">Delete Account</p>
              <p className="text-xs text-muted-foreground">
                Permanently delete your account and all data
              </p>
            </div>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setShowDeleteDialog(true)}
            >
              Delete
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Dialogs */}
      <ChangePasswordDialog
        open={showPasswordDialog}
        onOpenChange={setShowPasswordDialog}
      />
      <DeleteAccountDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
      />
    </div>
  );
}
