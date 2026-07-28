// ==========================================================================
// Posts Service
// ==========================================================================

import { supabase } from '../config/supabase.js';

/** Fetches recent posts with author info and whether the current user liked each one. */
export async function getFeedPosts({ limit = 20, before = null, authorId = null } = {}) {
  let query = supabase
    .from('posts')
    .select(`
      id, caption, media_url, media_type, like_count, comment_count, created_at, author_id,
      profiles!posts_author_id_fkey ( username, full_name, avatar_url, is_verified )
    `)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (before) query = query.lt('created_at', before);
  if (authorId) query = query.eq('author_id', authorId);

  const { data, error } = await query;
  if (error) return { success: false, error: error.message };
  return { success: true, posts: data };
}

/** Which of the given post ids has the current user liked? Returns a Set of post ids. */
export async function getLikedPostIds(userId, postIds) {
  if (!postIds.length) return new Set();
  const { data, error } = await supabase
    .from('likes')
    .select('post_id')
    .eq('user_id', userId)
    .in('post_id', postIds);
  if (error) return new Set();
  return new Set(data.map((row) => row.post_id));
}

export async function createPost({ authorId, caption, mediaFile }) {
  let mediaUrl = null;
  let mediaType = null;

  if (mediaFile) {
    const maxBytes = 25 * 1024 * 1024; // 25MB
    if (mediaFile.size > maxBytes) return { success: false, error: 'File must be under 25MB.' };

    const isImage = mediaFile.type.startsWith('image/');
    const isVideo = mediaFile.type.startsWith('video/');
    if (!isImage && !isVideo) return { success: false, error: 'File must be an image or video.' };

    const ext = mediaFile.name.split('.').pop();
    const path = `${authorId}/${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('post-media')
      .upload(path, mediaFile, { cacheControl: '3600', upsert: false });

    if (uploadError) return { success: false, error: uploadError.message };

    const { data: urlData } = supabase.storage.from('post-media').getPublicUrl(path);
    mediaUrl = urlData.publicUrl;
    mediaType = isImage ? 'image' : 'video';
  }

  if (!caption?.trim() && !mediaUrl) {
    return { success: false, error: 'Write something or add a photo/video.' };
  }

  const { data, error } = await supabase
    .from('posts')
    .insert({ author_id: authorId, caption: caption?.trim() || '', media_url: mediaUrl, media_type: mediaType })
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  return { success: true, post: data };
}

export async function deletePost(postId) {
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function likePost(postId, userId) {
  const { error } = await supabase.from('likes').insert({ post_id: postId, user_id: userId });
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function unlikePost(postId, userId) {
  const { error } = await supabase.from('likes').delete().eq('post_id', postId).eq('user_id', userId);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function getComments(postId) {
  const { data, error } = await supabase
    .from('comments')
    .select(`
      id, content, created_at, author_id,
      profiles!comments_author_id_fkey ( username, full_name, avatar_url )
    `)
    .eq('post_id', postId)
    .order('created_at', { ascending: true });

  if (error) return { success: false, error: error.message };
  return { success: true, comments: data };
}

export async function addComment({ postId, authorId, content }) {
  if (!content?.trim()) return { success: false, error: 'Comment cannot be empty.' };

  const { data, error } = await supabase
    .from('comments')
    .insert({ post_id: postId, author_id: authorId, content: content.trim() })
    .select(`id, content, created_at, author_id, profiles!comments_author_id_fkey ( username, full_name, avatar_url )`)
    .single();

  if (error) return { success: false, error: error.message };
  return { success: true, comment: data };
}

export async function getPostById(postId) {
  const { data, error } = await supabase
    .from('posts')
    .select(`
      id, caption, media_url, media_type, like_count, comment_count, created_at, author_id,
      profiles!posts_author_id_fkey ( username, full_name, avatar_url, is_verified )
    `)
    .eq('id', postId)
    .single();
  if (error) return { success: false, error: error.message };
  return { success: true, post: data };
}

/** Total post count for a profile — used on the profile page stats row. */
export async function getPostCount(authorId) {
  const { count, error } = await supabase
    .from('posts')
    .select('id', { count: 'exact', head: true })
    .eq('author_id', authorId);
  if (error) return 0;
  return count || 0;
}
