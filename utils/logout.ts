import { supabase } from "./supabaseClient";

export const handleLogout = async (router: any) => {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;

    window.location.href = "/"; // Eliminate the need for router
  } catch (err) {
    console.error("Logout error:", err);
  }
};