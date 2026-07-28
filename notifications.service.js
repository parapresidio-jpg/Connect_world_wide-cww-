import { supabase } from '../config/supabase.js';

export async function getNotifications(userId, limit = 40) {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, type, message, is_read, created_at, post_id, actor_id, profiles!notifications_actor_id_fkey(username, full_name, avatar_url)')
    .eq('recipient_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return { success: false, error: error.message };
  return { success: true, notifications: data };
}

export async function getUnreadCount(userId) {
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_id', userId)
    .eq('is_read', false);
  if (error) return 0;
  return count || 0;
}

export async function markAllRead(userId) {
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('recipient_id', userId).eq('is_read', false);
  return { success: !error };
}

export function subscribeToNotifications(userId, onNotification) {
  return supabase
    .channel(`notifications:${userId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${userId}` }, (payload) => onNotification(payload.new))
    .subscribe();
}
