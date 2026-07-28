import { requireAuth } from '../services/auth.service.js';
import { getMessages, sendMessage, subscribeToMessages, unsubscribe, markChatRead } from '../services/chat.service.js';
import { supabase } from '../config/supabase.js';
import { escapeHtml } from '../utils/validators.js';

const session = await requireAuth('../auth/login.html');
const userId = session.user.id;

const params = new URLSearchParams(window.location.search);
const chatId = params.get('id');

const threadMessages = document.getElementById('threadMessages');
const threadName = document.getElementById('threadName');
const threadAvatar = document.getElementById('threadAvatar');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');

if (!chatId) {
  threadMessages.innerHTML = '<p style="text-align:center;color:var(--cww-text-muted);">Chat not found.</p>';
} else {
  await loadHeader();
  await loadMessages();
  markChatRead(chatId, userId);
  subscribeToMessages(chatId, (msg) => {
    if (msg.sender_id !== userId) appendMessage(msg, false);
  });
}

async function loadHeader() {
  const { data: others } = await supabase
    .from('chat_participants')
    .select('user_id, profiles!inner(username, full_name, avatar_url)')
    .eq('chat_id', chatId)
    .neq('user_id', userId)
    .limit(1);
  const other = others?.[0]?.profiles;
  threadName.textContent = other?.full_name || 'Chat';
  if (other?.avatar_url) {
    threadAvatar.style.backgroundImage = `url('${other.avatar_url}')`;
    threadAvatar.style.backgroundSize = 'cover';
  }
}

function bubbleHtml(msg, mine) {
  const media = msg.media_url
    ? (msg.media_type === 'image' ? `<img src="${escapeHtml(msg.media_url)}" alt="">` : `<a href="${escapeHtml(msg.media_url)}" style="color:inherit;text-decoration:underline;">Attachment</a>`)
    : '';
  const time = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return `<div class="msg-bubble ${mine ? 'mine' : 'theirs'}">${media}${msg.content ? escapeHtml(msg.content) : ''}<span class="msg-time">${time}</span></div>`;
}

function appendMessage(msg, mine) {
  const emptyMsg = threadMessages.querySelector('p');
  if (emptyMsg) emptyMsg.remove();
  threadMessages.insertAdjacentHTML('beforeend', bubbleHtml(msg, mine));
  threadMessages.scrollTop = threadMessages.scrollHeight;
}

async function loadMessages() {
  const result = await getMessages(chatId);
  if (!result.success || !result.messages.length) {
    threadMessages.innerHTML = '<p style="text-align:center;color:var(--cww-text-muted);">No messages yet. Say hello 👋</p>';
    return;
  }
  threadMessages.innerHTML = result.messages.map((m) => bubbleHtml(m, m.sender_id === userId)).join('');
  threadMessages.scrollTop = threadMessages.scrollHeight;
}

async function send() {
  const content = messageInput.value.trim();
  if (!content) return;
  messageInput.value = '';
  const result = await sendMessage({ chatId, senderId: userId, content });
  if (result.success) appendMessage(result.message, true);
}

sendBtn.addEventListener('click', send);
messageInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
