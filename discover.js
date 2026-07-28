import { requireAuth } from '../services/auth.service.js';
import { searchPeople, followUser, unfollowUser, isFollowing } from '../services/discover.service.js';
import { getGroups, joinGroup, isGroupMember } from '../services/groups.service.js';
import { getCommunities, joinCommunity, isCommunityMember } from '../services/communities.service.js';
import { getOrCreateDirectChat } from '../services/chat.service.js';
import { escapeHtml } from '../utils/validators.js';

const session = await requireAuth('../auth/login.html');
const userId = session.user.id;

const listEl = document.getElementById('discoverList');
const searchInput = document.getElementById('searchInput');
const tabs = document.querySelectorAll('.discover-tabs .feed-tab');
let activeTab = 'people';

async function renderPeople(query) {
  const result = await searchPeople(query);
  if (!result.success || !result.people.length) {
    listEl.innerHTML = '<p style="text-align:center;color:var(--cww-text-muted);padding:24px;">No people found.</p>';
    return;
  }
  const rows = await Promise.all(result.people.filter(p => p.id !== userId).map(async (p) => {
    const following = await isFollowing(userId, p.id);
    return `
      <div class="discover-row glass-card" data-user-id="${p.id}">
        <div class="avatar-sm" style="${p.avatar_url ? `background-image:url('${escapeHtml(p.avatar_url)}');background-size:cover;` : ''}"></div>
        <div class="discover-row-body">
          <div class="discover-row-name">${escapeHtml(p.full_name)}</div>
          <div class="discover-row-sub">@${escapeHtml(p.username)}</div>
        </div>
        <button class="btn btn-ghost follow-btn" data-following="${following}">${following ? 'Following' : 'Follow'}</button>
        <button class="btn btn-ghost msg-btn">Message</button>
      </div>`;
  }));
  listEl.innerHTML = rows.join('');

  listEl.querySelectorAll('.follow-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const row = btn.closest('.discover-row');
      const targetId = row.dataset.userId;
      const following = btn.dataset.following === 'true';
      btn.disabled = true;
      const res = following ? await unfollowUser(userId, targetId) : await followUser(userId, targetId);
      if (res.success) {
        btn.dataset.following = String(!following);
        btn.textContent = !following ? 'Following' : 'Follow';
      }
      btn.disabled = false;
    });
  });

  listEl.querySelectorAll('.msg-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const row = btn.closest('.discover-row');
      const targetId = row.dataset.userId;
      const res = await getOrCreateDirectChat(userId, targetId);
      if (res.success) window.location.href = `chat.html?id=${res.chatId}`;
    });
  });
}

async function renderGroups() {
  const result = await getGroups();
  if (!result.success || !result.groups.length) {
    listEl.innerHTML = '<p style="text-align:center;color:var(--cww-text-muted);padding:24px;">No groups yet. Create one!</p>';
    return;
  }
  listEl.innerHTML = result.groups.map((g) => `
    <a href="group-detail.html?id=${g.id}" class="discover-row glass-card">
      <div class="avatar-sm" style="${g.cover_url ? `background-image:url('${escapeHtml(g.cover_url)}');background-size:cover;` : ''}"></div>
      <div class="discover-row-body">
        <div class="discover-row-name">${escapeHtml(g.name)} ${g.is_private ? '🔒' : ''}</div>
        <div class="discover-row-sub">${g.group_members?.[0]?.count || 0} members</div>
      </div>
    </a>`).join('');
}

async function renderCommunities() {
  const result = await getCommunities();
  if (!result.success || !result.communities.length) {
    listEl.innerHTML = '<p style="text-align:center;color:var(--cww-text-muted);padding:24px;">No communities yet. Create one!</p>';
    return;
  }
  listEl.innerHTML = result.communities.map((c) => `
    <a href="community-detail.html?id=${c.id}" class="discover-row glass-card">
      <div class="avatar-sm" style="${c.cover_url ? `background-image:url('${escapeHtml(c.cover_url)}');background-size:cover;` : ''}"></div>
      <div class="discover-row-body">
        <div class="discover-row-name">${escapeHtml(c.name)} ${c.is_private ? '🔒' : ''}</div>
        <div class="discover-row-sub">${c.community_members?.[0]?.count || 0} members</div>
      </div>
    </a>`).join('');
}

async function render() {
  listEl.innerHTML = '<p style="text-align:center;color:var(--cww-text-muted);padding:24px;">Loading…</p>';
  if (activeTab === 'people') await renderPeople(searchInput.value.trim());
  else if (activeTab === 'groups') await renderGroups();
  else await renderCommunities();
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    activeTab = tab.dataset.tab;
    render();
  });
});

let searchTimeout;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => { if (activeTab === 'people') render(); }, 350);
});

render();
