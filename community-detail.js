import { requireAuth } from '../services/auth.service.js';
import { getCommunityById, isCommunityMember, joinCommunity, leaveCommunity, getAnnouncements } from '../services/communities.service.js';
import { escapeHtml } from '../utils/validators.js';

const session = await requireAuth('../auth/login.html');
const userId = session.user.id;
const communityId = new URLSearchParams(window.location.search).get('id');

const joinBtn = document.getElementById('joinBtn');

async function load() {
  const result = await getCommunityById(communityId);
  if (!result.success) {
    document.getElementById('communityName').textContent = 'Community not found';
    return;
  }
  const c = result.community;
  document.getElementById('communityName').textContent = c.name;
  document.getElementById('communityDesc').textContent = c.description || '';
  document.getElementById('communityMeta').textContent = c.is_private ? 'Private community' : 'Public community';
  if (c.cover_url) document.getElementById('communityCover').style.backgroundImage = `url('${escapeHtml(c.cover_url)}')`;

  const membership = await isCommunityMember(communityId, userId);
  joinBtn.textContent = membership.isMember ? 'Leave' : 'Join';

  joinBtn.onclick = async () => {
    joinBtn.disabled = true;
    const nowMember = joinBtn.textContent === 'Leave';
    const res = nowMember ? await leaveCommunity(communityId, userId) : await joinCommunity(communityId, userId);
    if (res.success) await load();
    joinBtn.disabled = false;
  };

  const annResult = await getAnnouncements(communityId);
  const list = document.getElementById('announcementList');
  if (annResult.success && annResult.announcements.length) {
    list.innerHTML = annResult.announcements.map((a) => `
      <div class="settings-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
        <strong>${escapeHtml(a.profiles.full_name)}</strong>
        <span>${escapeHtml(a.content)}</span>
      </div>`).join('');
  } else {
    list.innerHTML = '<p style="color:var(--cww-text-muted);font-size:13px;">No announcements yet.</p>';
  }
}

load();
