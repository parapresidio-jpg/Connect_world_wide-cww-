import { supabase } from '../config/supabase.js';

export async function createGroup({ name, description, creatorId, isPrivate = false }) {
  const { data: chat, error: chatErr } = await supabase
    .from('chats').insert({ is_group: true, name, created_by: creatorId }).select().single();
  if (chatErr) return { success: false, error: chatErr.message };

  const { data: group, error: groupErr } = await supabase
    .from('groups')
    .insert({ name, description, created_by: creatorId, is_private: isPrivate, chat_id: chat.id })
    .select().single();
  if (groupErr) return { success: false, error: groupErr.message };

  await supabase.from('group_members').insert({ group_id: group.id, user_id: creatorId, role: 'admin' });
  await supabase.from('chat_participants').insert({ chat_id: chat.id, user_id: creatorId });

  return { success: true, group };
}

export async function getGroups({ limit = 30 } = {}) {
  const { data, error } = await supabase
    .from('groups')
    .select('id, name, description, cover_url, is_private, created_at, group_members(count)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return { success: false, error: error.message };
  return { success: true, groups: data };
}

export async function getGroupById(groupId) {
  const { data, error } = await supabase.from('groups').select('*').eq('id', groupId).single();
  if (error) return { success: false, error: error.message };
  return { success: true, group: data };
}

export async function isGroupMember(groupId, userId) {
  const { data } = await supabase.from('group_members').select('role').eq('group_id', groupId).eq('user_id', userId).maybeSingle();
  return data ? { isMember: true, role: data.role } : { isMember: false, role: null };
}

export async function joinGroup(groupId, userId) {
  const { error } = await supabase.from('group_members').insert({ group_id: groupId, user_id: userId });
  if (error) return { success: false, error: error.message };

  const { data: group } = await supabase.from('groups').select('chat_id').eq('id', groupId).single();
  if (group?.chat_id) await supabase.from('chat_participants').insert({ chat_id: group.chat_id, user_id: userId });

  return { success: true };
}

export async function leaveGroup(groupId, userId) {
  const { error } = await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function getGroupMembers(groupId) {
  const { data, error } = await supabase
    .from('group_members')
    .select('user_id, role, joined_at, profiles!inner(username, full_name, avatar_url)')
    .eq('group_id', groupId);
  if (error) return { success: false, error: error.message };
  return { success: true, members: data };
}
