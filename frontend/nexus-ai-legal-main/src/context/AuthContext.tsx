import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { User as SupabaseUser, Session } from '@supabase/supabase-js';
import { toast } from 'sonner';

export type UserRole = 'lawyer' | 'law_firm_admin' | 'junior_advocate' | 'clerk';

interface Profile {
  id: string;
  user_id: string;
  email: string;
  name: string;
  bar_council_number: string | null;
  firm_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

interface UserWithProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  barCouncilNumber?: string;
  firmName?: string;
  phone?: string;
  avatarUrl?: string;
  createdAt: Date;
}

interface AuthContextType {
  user: UserWithProfile | null;
  session: Session | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

interface RegisterData {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  barCouncilNumber?: string;
  firmName?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserWithProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Safety timeout - ensure isLoading becomes false within 3 seconds
    const safetyTimeout = setTimeout(() => {
      setIsLoading(false);
    }, 3000);

    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);

        if (session?.user) {
          // Defer profile fetch to avoid blocking
          setTimeout(() => {
            fetchUserProfile(session.user.id);
          }, 0);
        } else {
          setUser(null);
          setIsLoading(false);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        fetchUserProfile(session.user.id);
      } else {
        setIsLoading(false);
      }
    }).catch((error) => {
      console.error('Error getting session:', error);
      setIsLoading(false);
    });

    return () => {
      clearTimeout(safetyTimeout);
      subscription.unsubscribe();
    };
  }, []);

  const fetchUserProfile = async (userId: string) => {
    try {
      // 1. First attempt to fetch
      let { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      // 2. Fallback: Create or Upsert profile if missing
      if (!profile) {
        console.log("Profile missing, attempting fallback creation...");
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const newProfile = {
            user_id: userId,
            email: user.email || '',
            name: user.user_metadata?.name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
            avatar_url: user.user_metadata?.avatar_url || null,
          };

          // Try to upsert (handles race conditions where trigger might have just finished)
          const { data: upsertData, error: insertError } = await supabase
            .from('profiles')
            .upsert([newProfile], { onConflict: 'user_id' })
            .select()
            .single();

          if (insertError) {
            console.error("Fallback creation failed:", insertError);
            // One last try to fetch, maybe trigger beat us
            const { data: retryProfile } = await supabase
              .from('profiles')
              .select('*')
              .eq('user_id', userId)
              .maybeSingle();

            if (retryProfile) profile = retryProfile;
          } else if (upsertData) {
            profile = upsertData;
          }
        }
      }

      if (!profile) {
        throw new Error("Could not create or find user profile. Please try again.");
      }

      // Fetch role
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();

      // We don't throw on role error, just default to lawyer
      // if (roleError) throw roleError; 

      if (profile) {
        setUser({
          id: userId,
          email: profile.email,
          name: profile.name,
          role: (roleData?.role as UserRole) || 'lawyer',
          barCouncilNumber: profile.bar_council_number || undefined,
          firmName: profile.firm_name || undefined,
          phone: profile.phone || undefined,
          avatarUrl: profile.avatar_url || undefined,
          createdAt: new Date(profile.created_at),
        });
      }
    } catch (error: any) {
      console.error('Error fetching user profile:', error);
      // Don't logout - just set minimal user from what we have
      // The userId was passed from the session, so we can construct a basic user
      setUser({
        id: userId,
        email: 'user@example.com', // Placeholder - will be updated on next successful fetch
        name: 'User',
        role: 'lawyer',
        createdAt: new Date(),
      });
      console.log('Using minimal user data due to profile fetch error');
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      toast.success('Welcome back!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to sign in');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
          queryParams: {
            prompt: 'select_account',  // Forces Google to show account selection
          },
        },
      });

      if (error) throw error;
    } catch (error: any) {
      toast.error(error.message || 'Failed to sign in with Google');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
      setSession(null);
      toast.success('Signed out successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to sign out');
    }
  };

  const register = async (data: RegisterData) => {
    setIsLoading(true);
    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            name: data.name,
            role: data.role,
            bar_council_number: data.barCouncilNumber,
            firm_name: data.firmName,
          },
        },
      });

      if (error) throw error;

      // Update profile with additional data
      if (authData.user) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            bar_council_number: data.barCouncilNumber,
            firm_name: data.firmName,
          })
          .eq('user_id', authData.user.id);

        if (updateError) {
          console.error('Error updating profile:', updateError);
        }
      }

      toast.success('Account created successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create account');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (session?.user) {
      await fetchUserProfile(session.user.id);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isAuthenticated: !!user,
      isLoading,
      login,
      loginWithGoogle,
      logout,
      register,
      refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
