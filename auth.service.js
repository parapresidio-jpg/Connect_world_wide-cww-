// ==========================================================================
// Auth Service
// Thin wrapper around Supabase Auth so every page calls the same functions
// instead of touching the client directly. Keeps auth logic in one place.
// ==========================================================================

import { supabase } from '../config/supabase.js';

/**
 * Registers a new user, creates their `profiles` row via the DB trigger
 * (see database/schema.sql — handle_new_user trigger), and sends a
 * verification email automatically (Supabase default).
 */
export async function registerUser({ email, password, fullName, username }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        username: username,
      },
      emailRedirectTo: `${window.location.origin}/auth/login.html?verified=1`,
    },
  });

  if (error) return { success: false, error: mapAuthError(error) };
  return { success: true, user: data.user };
}

export async function loginUser({ email, password, rememberMe }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { success: false, error: mapAuthError(error) };

  // "Remember me" toggles whether the session persists past the browser
  // session. Supabase persists by default; when unchecked we flag the
  // session as session-only so app.js clears it on tab close.
  localStorage.setItem('cww_remember_me', rememberMe ? '1' : '0');

  return { success: true, user: data.user, session: data.session };
}

export async function logoutUser() {
  const { error } = await supabase.auth.signOut();
  return { success: !error, error: error ? mapAuthError(error) : null };
}

export async function requestPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/reset-password.html`,
  });
  if (error) return { success: false, error: mapAuthError(error) };
  return { success: true };
}

export async function updatePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { success: false, error: mapAuthError(error) };
  return { success: true };
}

export async function getCurrentSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/**
 * Guards a page: redirects to login if there's no active session.
 * Call at the top of any protected page (home, profile, chat, etc.).
 */
export async function requireAuth(redirectTo = '/auth/login.html') {
  const session = await getCurrentSession();
  if (!session) {
    window.location.href = redirectTo;
    return null;
  }
  return session;
}

// Keeps the UI in sync across tabs (login in one tab, logout in another).
export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange((event, session) => callback(event, session));
}

/** Translates raw Supabase error messages into user-facing copy. */
function mapAuthError(error) {
  const msg = error?.message || '';
  if (msg.includes('Invalid login credentials')) return 'Incorrect email or password.';
  if (msg.includes('already registered')) return 'An account with this email already exists.';
  if (msg.includes('Email not confirmed')) return 'Please verify your email before logging in.';
  if (msg.includes('Password should be')) return 'Password does not meet the minimum requirements.';
  return msg || 'Something went wrong. Please try again.';
}
