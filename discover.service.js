import { supabase } from '../config/supabase.js';

export async function searchPeople(query, limit = 20) {
  if (!query?.trim()) {
    const { data, error } = await supabase.from('profiles').select('id, username, full_name, avatar_url, is_verified').eq('is_banned', false).order('created_at', { ascending: false }).limit(limit);
    if (error) return { success: false, error: error.message };
    return { success: true, people: data };
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, full_name, avatar_url, is_verified')
    .eq('is_banned', false)
    .or(`username.ilike.%${query}%,full_name.ilike.%${query}%`)
    .limit(limit);
  if (error) return { success: false, error: error.message };
  return { success: true, people: data };
}

export async function followUser(followerId, followingId) {
  const { error } = await supabase.from('follows').insert({ follower_id: followerId, following_id: followingId });
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function unfollowUser(followerId, followingId) {
  const { error } = await supabase.from('follows').delete().eq('follower_id', followerId).eq('following_id', followingId);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function isFollowing(followerId, followingId) {
  const { data } = await supabase.from('follows').select('follower_id').eq('follower_id', followerId).eq('following_id', followingId).maybeSingle();
  return !!data;
}

export async function getFollowCounts(userId) {
  const { count: followers } = await supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', userId);
  const { count: following } = await supabase.from('follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', userId);
  return { followers: followers || 0, following: following || 0 };
}
