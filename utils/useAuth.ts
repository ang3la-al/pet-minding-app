import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "../utils/supabaseClient";
import { showNotification } from "@mantine/notifications";

interface User {
  id: string;
  email?: string;
  name?: string;
  avatar_url?: string | null;
  role?: string;
}

interface Profile {
  verification_status: string;
  id: string;
  username: string | null;
  user_type: string | null;
  dob: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  postcode: string | null;
  full_name: string | null;
  avatar_url: string | null;
  verified: boolean;
  verification_doc_url: string | null;
  is_suspended?: boolean;
}

interface UseAuthReturn {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialized = useRef(false);

  const fetchUserProfile = useCallback(async (userId: string): Promise<Profile | null> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (error) throw error;
      return data;
    } catch (err) {
      console.error("Error fetching profile:", err);
      return null;
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      // Skip if we already have data
      if (user && profile && !initialized.current) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) throw error;
      
      if (!session?.user) {
        setUser(null);
        setProfile(null);
        return;
      }

      // Only update if user changed or we're initializing
      if (!user || user.id !== session.user.id || !profile) {
        const profile = await fetchUserProfile(session.user.id);
        setUser({
          id: session.user.id,
          email: session.user.email,
          name: profile?.full_name || session.user.email?.split('@')[0] || "User",
          avatar_url: profile?.avatar_url || null,
          role: profile?.user_type || undefined,
        });
        setProfile(profile);
      }
    } catch (err: any) {
      setError(err.message || "Failed to refresh session");
    } finally {
      setLoading(false);
      initialized.current = true;
    }
  }, [user, profile, fetchUserProfile]);

  const signOut = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      setUser(null);
      setProfile(null);
      initialized.current = false;
      
      showNotification({
        title: "Success",
        message: "You have been signed out",
        color: "teal",
      });
    } catch (err: any) {
      showNotification({
        title: "Error",
        message: err.message || "Failed to sign out",
        color: "red",
      });
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      if (mounted && !initialized.current) {
        await refresh();
      }
    };

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;

        // Only refresh on meaningful auth changes
        if (event === "SIGNED_OUT") {
          setUser(null);
          setProfile(null);
          initialized.current = false;
        } else if ((event === "SIGNED_IN" || event === "USER_UPDATED") && 
                  (!user || user.id !== session?.user.id)) {
          await refresh();
        }
      }
    );

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [refresh, user?.id]);

  return { 
    user, 
    profile, 
    loading, 
    error,
    signOut,
    refresh
  };
}