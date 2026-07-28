import { requireAuth } from '../services/auth.service.js';
import { getGroupById, isGroupMember, joinGroup, leaveGroup } from '../services/groups.service.js';
import { escapeHtml } from '../utils/validators.js';

const session = await requireAuth('../auth/login.html');
const userId = session.user.id;
const groupId = new URLSearchParams(window.location.search).get('id');

const joinBtn = document.getElementById('joinBtn');
const openChatBtn = document.getElementById('openChatBtn');

async function load() {
  const result = await getGroupById(groupId);
  if (!result.success) {
    document.getElementById('groupName').textContent = 'Group not found';
    return;
  }
  const g = result.group;
  document.getElementById('groupName').textContent = g.name;
  document.getElementById('groupDesc').textContent = g.description || '';
  document.getElementById('groupMeta').textContent = g.is_private ? 'Private group' : 'Public group';
  if (g.cover_url) document.getElementById('groupCover').style.backgroundImage = `url('${escapeHtml(g.cover_url)}')`;

  const membership = await isGroupMember(groupId, userId);
  if (membership.isMember) {
    joinBtn.textContent = 'Leave';
    if (g.chat_id) { openChatBtn.hidden = false; openChatBtn.href = `chat.html?id=${g.chat_id}`; }
  } else {
    joinBtn.textContent = 'Join';
  }

  joinBtn.onclick = async () => {
    joinBtn.disabled = true;
    const nowMember = joinBtn.textContent === 'Leave';
    const res = nowMember ? await leaveGroup(groupId, userId) : await joinGroup(groupId, userId);
    if (res.success) await load();
    joinBtn.disabled = false;
  };
}

load();
