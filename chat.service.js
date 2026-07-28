import { supabase } from '../config/supabase.js';

/** Finds an existing 1:1 chat between two users, or creates one. */
export async function getOrCreateDirectChat(userId, otherUserId) {
  const { data: existing } = await supabase
    .from('chat_participants')
    .select('chat_id, chats!inner(is_group)')
    .eq('user_id', userId);

  if (existing) {
    for (const row of existing) {
      if (row.chats.is_group) continue;
      const { data: other } = await supabase
        .from('chat_participants')
        .select('user_id')
        .eq('chat_id', row.chat_id)
        .eq('user_id', otherUserId)
        .maybeSingle();
      if (other) return { success: true, chatId: row.chat_id };
    }
  }

  const { data: chat, error: chatErr } = await supabase
    .from('chats')
    .insert({ is_group: false, created_by: userId })
    .select()
    .single();
  if (chatErr) return { success: false, error: chatErr.message };

  const { error: partErr } = await supabase.from('chat_participants').insert([
    { chat_id: chat.id, user_id: userId },
    { chat_id: chat.id, user_id: otherUserId },
  ]);
  if (partErr) return { success: false, error: partErr.message };

  return { success: true, chatId: chat.id };
}

export async function getChatList(userId) {
  const { data, error } = await supabase
    .from('chat_participants')
    .select(`
      chat_id, last_read_at,
      chats!inner ( id, is_group, name, created_at )
    `)
    .eq('user_id', userId);
  if (error) return { success: false, error: error.message };

  const chats = [];
  for (const row of data) {
    const chatId = row.chat_id;
    const { data: lastMsg } = await supabase
      .from('messages')
      .select('content, media_type, created_at, sender_id')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    let otherUser = null;
    if (!row.chats.is_group) {
      const { data: others } = await supabase
        .from('chat_participants')
        .select('user_id, profiles!inner(username, full_name, avatar_url)')
        .eq('chat_id', chatId)
        .neq('user_id', userId)
        .limit(1);
      otherUser = others?.[0]?.profiles || null;
    }

    chats.push({
      chatId,
      isGroup: row.chats.is_group,
      name: row.chats.name,
      lastMessage: lastMsg,
      otherUser,
      lastReadAt: row.last_read_at,
    });
  }

  chats.sort((a, b) => new Date(b.lastMessage?.created_at || 0) - new Date(a.lastMessage?.created_at || 0));
  return { success: true, chats };
}

export async function getMessages(chatId, limit = 50) {
  const { data, error } = await supabase
    .from('messages')
    .select(`id, content, media_url, media_type, created_at, sender_id, profiles!inner(username, full_name, avatar_url)`)
    .eq('chat_id', chatId)
    .order('created_at', { ascending: true })
    .limit(limit);
  if (error) return { success: false, error: error.message };
  return { success: true, messages: data };
}

export async function sendMessage({ chatId, senderId, content, mediaFile }) {
  let mediaUrl = null;
  let mediaType = null;

  if (mediaFile) {
    const ext = mediaFile.name.split('.').pop();
    const path = `${senderId}/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('chat-media').upload(path, mediaFile);
    if (upErr) return { success: false, error: upErr.message };
    const { data: urlData } = supabase.storage.from('chat-media').getPublicUrl(path);
    mediaUrl = urlData.publicUrl;
    mediaType = mediaFile.type.startsWith('image/') ? 'image'
      : mediaFile.type.startsWith('video/') ? 'video'
      : mediaFile.type.startsWith('audio/') ? 'audio' : 'file';
  }

  if (!content?.trim() && !mediaUrl) return { success: false, error: 'Message is empty.' };

  const { data, error } = await supabase
    .from('messages')
    .insert({ chat_id: chatId, sender_id: senderId, content: content?.trim() || null, media_url: mediaUrl, media_type: mediaType })
    .select()
    .single();
  if (error) return { success: false, error: error.message };

  await supabase.from('chat_participants').update({ last_read_at: new Date().toISOString() }).eq('chat_id', chatId).eq('user_id', senderId);

  return { success: true, message: data };
}

export async function markChatRead(chatId, userId) {
  await supabase.from('chat_participants').update({ last_read_at: new Date().toISOString() }).eq('chat_id', chatId).eq('user_id', userId);
}

/** Subscribes to new messages in a chat via Supabase Realtime. Returns the channel so callers can unsubscribe. */
export function subscribeToMessages(chatId, onMessage) {
  const channel = supabase
    .channel(`messages:${chatId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` }, (payload) => {
      onMessage(payload.new);
    })
    .subscribe();
  return channel;
}

export function unsubscribe(channel) {
  if (channel) supabase.removeChannel(channel);
}
