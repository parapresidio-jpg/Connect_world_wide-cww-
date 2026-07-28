import { requireAuth } from '../services/auth.service.js';
import { getNotifications, markAllRead } from '../services/notifications.service.js';
import { escapeHtml } from '../utils/validators.js';

const session = await requireAuth('../auth/login.html');
const userId = session.user.id;
const notifList = document.getElementById('notifList');

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'now';
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

const VERBS = { like: 'liked your post', comment: 'commented on your post', reply: 'replied to your comment', mention: 'mentioned you', follow: 'started following you', group_invite: 'invited you to a group', community_invite: 'invited you to a community', announcement: 'posted an announcement', verification: 'reviewed your verification request', message: 'sent you a message', system: '' };

async function load() {
  const result = await getNotifications(userId);
  if (!result.success || !result.notifications.length) {
    notifList.innerHTML = '<div class="empty-state"><h2>No alerts yet</h2><p>Likes, comments, and follows will show up here.</p></div>';
    return;
  }

  notifList.innerHTML = result.notifications.map((n) => {
    const actor = n.profiles;
    const actorName = actor ? escapeHtml(actor.full_name) : 'Someone';
    const verb = VERBS[n.type] || n.message || '';
    return `
      <div class="notif-row ${n.is_read ? '' : 'unread'}">
        <div class="avatar-sm" style="${actor?.avatar_url ? `background-image:url('${escapeHtml(actor.avatar_url)}');background-size:cover;` : ''}"></div>
        <div>
          <p class="notif-text"><strong>${actorName}</strong> ${escapeHtml(verb)}</p>
          <span class="notif-time">${timeAgo(n.created_at)}</span>
        </div>
      </div>`;
  }).join('');

  markAllRead(userId);
}

load();
