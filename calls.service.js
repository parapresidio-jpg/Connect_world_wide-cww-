import { supabase } from '../config/supabase.js';

// ==========================================================================
// Calls Service — data model + signaling hooks only.
// Actual audio/video streaming (getUserMedia, peer connections, TURN relay)
// is NOT implemented here — that needs a dedicated WebRTC integration
// (e.g. a provider like Daily.co/Agora, or a custom signaling + TURN
// server) layered on top of these call records. This gives the app a
// working call log and ringing/answer UI ready for that integration.
// ==========================================================================

export async function startCall({ chatId, callerId, callType }) {
  const { data, error } = await supabase
    .from('calls')
    .insert({ chat_id: chatId, caller_id: callerId, call_type: callType, status: 'ringing' })
    .select().single();
  if (error) return { success: false, error: error.message };
  return { success: true, call: data };
}

export async function updateCallStatus(callId, status) {
  const updates = { status };
  if (status === 'ended') updates.ended_at = new Date().toISOString();
  const { error } = await supabase.from('calls').update(updates).eq('id', callId);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export function subscribeToCall(callId, onUpdate) {
  return supabase
    .channel(`call:${callId}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'calls', filter: `id=eq.${callId}` }, (payload) => onUpdate(payload.new))
    .subscribe();
}

export async function getCallHistory(userId, limit = 30) {
  const { data, error } = await supabase
    .from('calls')
    .select('id, call_type, status, started_at, ended_at, caller_id, chat_id')
    .or(`caller_id.eq.${userId}`)
    .order('started_at', { ascending: false })
    .limit(limit);
  if (error) return { success: false, error: error.message };
  return { success: true, calls: data };
}
