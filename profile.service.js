// ==========================================================================
// Profile Service
// ==========================================================================

import { supabase } from '../config/supabase.js';

export async function getProfileById(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, full_name, bio, avatar_url, cover_url, is_verified, created_at')
    .eq('id', userId)
    .single();

  if (error) return { success: false, error: error.message };
  return { success: true, profile: data };
}

export async function getProfileByUsername(username) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, full_name, bio, avatar_url, cover_url, is_verified, created_at')
    .eq('username', username)
    .single();

  if (error) return { success: false, error: error.message };
  return { success: true, profile: data };
}

/**
 * Updates the editable fields on the caller's own profile.
 * RLS blocks writes to any other row, and blocks changes to
 * is_admin / is_verified / is_banned / is_suspended entirely — see
 * database/schema.sql's profiles_update_own policy.
 */
export async function updateProfile(userId, { fullName, bio, avatarUrl, coverUrl }) {
  const updates = { updated_at: new Date().toISOString() };
  if (fullName !== undefined) updates.full_name = fullName;
  if (bio !== undefined) updates.bio = bio;
  if (avatarUrl !== undefined) updates.avatar_url = avatarUrl;
  if (coverUrl !== undefined) updates.cover_url = coverUrl;

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  return { success: true, profile: data };
}

/**
 * Uploads an avatar or cover image to the `profile-media` bucket under
 * the user's own folder (required by the storage RLS policy), then
 * returns its public URL.
 */
export async function uploadProfileImage(userId, file, kind = 'avatar') {
  if (!file) return { success: false, error: 'No file selected.' };

  const maxBytes = 5 * 1024 * 1024; // 5MB
  if (file.size > maxBytes) return { success: false, error: 'Image must be under 5MB.' };
  if (!file.type.startsWith('image/')) return { success: false, error: 'File must be an image.' };

  const ext = file.name.split('.').pop();
  const path = `${userId}/${kind}-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('profile-media')
    .upload(path, file, { cacheControl: '3600', upsert: false });

  if (uploadError) return { success: false, error: uploadError.message };

  const { data } = supabase.storage.from('profile-media').getPublicUrl(path);
  return { success: true, url: data.publicUrl };
}
