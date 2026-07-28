import { supabase } from '../config/supabase.js';

export async function createCommunity({ name, description, creatorId, isPrivate = false }) {
  const { data, error } = await supabase
    .from('communities')
    .insert({ name, description, created_by: creatorId, is_private: isPrivate })
    .select().single();
  if (error) return { success: false, error: error.message };

  await supabase.from('community_members').insert({ community_id: data.id, user_id: creatorId, role: 'admin' });
  return { success: true, community: data };
}

export async function getCommunities({ limit = 30 } = {}) {
  const { data, error } = await supabase
    .from('communities')
    .select('id, name, description, cover_url, is_private, created_at, community_members(count)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return { success: false, error: error.message };
  return { success: true, communities: data };
}

export async function getCommunityById(id) {
  const { data, error } = await supabase.from('communities').select('*').eq('id', id).single();
  if (error) return { success: false, error: error.message };
  return { success: true, community: data };
}

export async function isCommunityMember(communityId, userId) {
  const { data } = await supabase.from('community_members').select('role').eq('community_id', communityId).eq('user_id', userId).maybeSingle();
  return data ? { isMember: true, role: data.role } : { isMember: false, role: null };
}

export async function joinCommunity(communityId, userId) {
  const { error } = await supabase.from('community_members').insert({ community_id: communityId, user_id: userId });
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function leaveCommunity(communityId, userId) {
  const { error } = await supabase.from('community_members').delete().eq('community_id', communityId).eq('user_id', userId);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function getAnnouncements(communityId) {
  const { data, error } = await supabase
    .from('community_announcements')
    .select('id, content, created_at, profiles!inner(username, full_name, avatar_url)')
    .eq('community_id', communityId)
    .order('created_at', { ascending: false });
  if (error) return { success: false, error: error.message };
  return { success: true, announcements: data };
}

export async function postAnnouncement({ communityId, authorId, content }) {
  const { error } = await supabase.from('community_announcements').insert({ community_id: communityId, author_id: authorId, content });
  if (error) return { success: false, error: error.message };
  return { success: true };
}
