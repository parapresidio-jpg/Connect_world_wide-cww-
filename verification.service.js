import { supabase } from '../config/supabase.js';

export async function submitVerificationRequest(userId, reason) {
  if (!reason?.trim()) return { success: false, error: 'Please explain why you should be verified.' };
  const { data: existing } = await supabase.from('verification_requests').select('id, status').eq('user_id', userId).eq('status', 'pending').maybeSingle();
  if (existing) return { success: false, error: 'You already have a pending verification request.' };

  const { error } = await supabase.from('verification_requests').insert({ user_id: userId, reason: reason.trim() });
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function getMyVerificationStatus(userId) {
  const { data } = await supabase.from('verification_requests').select('status, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(1).maybeSingle();
  return data || null;
}
