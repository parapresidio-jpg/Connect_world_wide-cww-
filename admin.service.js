import { supabase } from '../config/supabase.js';

/** Client-side guard only — the real enforcement is the is_admin RLS policies in the database. */
export async function checkIsAdmin(userId) {
  const { data } = await supabase.from('profiles').select('is_admin').eq('id', userId).maybeSingle();
  return !!data?.is_admin;
}

export async function getDashboardStats() {
  const [{ count: totalUsers }, { count: totalPosts }, { count: totalGroups }, { count: totalCommunities }, { count: openReports }] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('posts').select('id', { count: 'exact', head: true }),
    supabase.from('groups').select('id', { count: 'exact', head: true }),
    supabase.from('communities').select('id', { count: 'exact', head: true }),
    supabase.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
  ]);
  return { totalUsers: totalUsers || 0, totalPosts: totalPosts || 0, totalGroups: totalGroups || 0, totalCommunities: totalCommunities || 0, openReports: openReports || 0 };
}

export async function searchUsers(query) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, full_name, is_verified, is_banned, is_suspended, created_at')
    .or(`username.ilike.%${query}%,full_name.ilike.%${query}%`)
    .limit(30);
  if (error) return { success: false, error: error.message };
  return { success: true, users: data };
}

async function logAdminAction(adminId, action, targetType, targetId, details = {}) {
  await supabase.from('admin_logs').insert({ admin_id: adminId, action, target_type: targetType, target_id: targetId, details });
}

export async function setUserBanned(adminId, userId, banned) {
  const { error } = await supabase.from('profiles').update({ is_banned: banned }).eq('id', userId);
  if (error) return { success: false, error: error.message };
  await logAdminAction(adminId, banned ? 'ban_user' : 'unban_user', 'user', userId);
  return { success: true };
}

export async function setUserSuspended(adminId, userId, suspended) {
  const { error } = await supabase.from('profiles').update({ is_suspended: suspended }).eq('id', userId);
  if (error) return { success: false, error: error.message };
  await logAdminAction(adminId, suspended ? 'suspend_user' : 'unsuspend_user', 'user', userId);
  return { success: true };
}

export async function adminDeletePost(adminId, postId) {
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) return { success: false, error: error.message };
  await logAdminAction(adminId, 'delete_post', 'post', postId);
  return { success: true };
}

export async function getPendingVerifications() {
  const { data, error } = await supabase
    .from('verification_requests')
    .select('id, reason, status, created_at, user_id, profiles!inner(username, full_name)')
    .eq('status', 'pending')
    .order('created_at', { ascending: true });
  if (error) return { success: false, error: error.message };
  return { success: true, requests: data };
}

export async function reviewVerification(adminId, requestId, userId, approve) {
  const { error: reqErr } = await supabase
    .from('verification_requests')
    .update({ status: approve ? 'approved' : 'rejected', reviewed_by: adminId, reviewed_at: new Date().toISOString() })
    .eq('id', requestId);
  if (reqErr) return { success: false, error: reqErr.message };

  if (approve) {
    const { error: profErr } = await supabase.from('profiles').update({ is_verified: true }).eq('id', userId);
    if (profErr) return { success: false, error: profErr.message };
  }
  await logAdminAction(adminId, approve ? 'approve_verification' : 'reject_verification', 'user', userId);
  return { success: true };
}

export async function getOpenReports() {
  const { data, error } = await supabase
    .from('reports')
    .select('id, target_type, target_id, reason, status, created_at, reporter_id, profiles!inner(username, full_name)')
    .eq('status', 'open')
    .order('created_at', { ascending: true });
  if (error) return { success: false, error: error.message };
  return { success: true, reports: data };
}

export async function resolveReport(adminId, reportId, resolution) {
  const { error } = await supabase.from('reports').update({ status: resolution }).eq('id', reportId);
  if (error) return { success: false, error: error.message };
  await logAdminAction(adminId, `report_${resolution}`, 'report', reportId);
  return { success: true };
}

export async function sendGlobalAnnouncement(adminId, message) {
  const { data: users, error } = await supabase.from('profiles').select('id');
  if (error) return { success: false, error: error.message };
  const rows = users.map((u) => ({ recipient_id: u.id, actor_id: adminId, type: 'announcement', message }));
  const { error: insErr } = await supabase.from('notifications').insert(rows);
  if (insErr) return { success: false, error: insErr.message };
  await logAdminAction(adminId, 'global_announcement', null, null, { message });
  return { success: true };
}
