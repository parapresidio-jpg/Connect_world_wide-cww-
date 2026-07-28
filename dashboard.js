import { requireAuth, logoutUser } from '../services/auth.service.js';
import {
  checkIsAdmin, getDashboardStats, searchUsers, setUserBanned, setUserSuspended,
  getPendingVerifications, reviewVerification, getOpenReports, resolveReport, sendGlobalAnnouncement,
} from '../services/admin.service.js';
import { escapeHtml } from '../utils/validators.js';
import { supabase } from '../config/supabase.js';

const session = await requireAuth('index.html');
const userId = session.user.id;

const isAdmin = await checkIsAdmin(userId);
if (!isAdmin) {
  await supabase.auth.signOut();
  window.location.href = 'index.html';
}

const content = document.getElementById('adminContent');
const tabs = document.querySelectorAll('.admin-tabs .feed-tab');
let activeTab = 'overview';

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await logoutUser();
  window.location.href = 'index.html';
});

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    activeTab = tab.dataset.tab;
    render();
  });
});

async function renderOverview() {
  const stats = await getDashboardStats();
  content.innerHTML = `
    <div class="admin-stats-grid">
      <div class="admin-stat-card glass-card"><strong>${stats.totalUsers}</strong><span>Total Users</span></div>
      <div class="admin-stat-card glass-card"><strong>${stats.totalPosts}</strong><span>Total Posts</span></div>
      <div class="admin-stat-card glass-card"><strong>${stats.totalGroups}</strong><span>Groups</span></div>
      <div class="admin-stat-card glass-card"><strong>${stats.totalCommunities}</strong><span>Communities</span></div>
      <div class="admin-stat-card glass-card"><strong>${stats.openReports}</strong><span>Open Reports</span></div>
    </div>
  `;
}

async function renderUsers() {
  content.innerHTML = `
    <div class="admin-panel">
      <div class="input-wrap"><input type="text" id="userSearch" placeholder="Search users by name or username"></div>
      <div id="userResults"></div>
    </div>
  `;
  const searchInput = document.getElementById('userSearch');
  const resultsEl = document.getElementById('userResults');

  async function search(q) {
    const result = await searchUsers(q || '');
    if (!result.success || !result.users.length) {
      resultsEl.innerHTML = '<p style="color:var(--cww-text-muted);text-align:center;padding:16px;">No users found.</p>';
      return;
    }
    resultsEl.innerHTML = result.users.map((u) => `
      <div class="admin-row glass-card">
        <div class="admin-row-info">
          <strong>${escapeHtml(u.full_name)} ${u.is_banned ? '<span class="admin-badge">Banned</span>' : ''}</strong>
          <span>@${escapeHtml(u.username)}</span>
        </div>
        <div class="admin-row-actions">
          <button class="btn btn-ghost btn-sm ban-btn" data-id="${u.id}" data-banned="${u.is_banned}">${u.is_banned ? 'Unban' : 'Ban'}</button>
        </div>
      </div>`).join('');

    resultsEl.querySelectorAll('.ban-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        const banned = btn.dataset.banned === 'true';
        await setUserBanned(userId, btn.dataset.id, !banned);
        search(searchInput.value.trim());
      });
    });
  }

  let t;
  searchInput.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => search(searchInput.value.trim()), 300); });
  search('');
}

async function renderVerification() {
  const result = await getPendingVerifications();
  if (!result.success || !result.requests.length) {
    content.innerHTML = '<div class="admin-panel"><p style="color:var(--cww-text-muted);text-align:center;padding:24px;">No pending requests.</p></div>';
    return;
  }
  content.innerHTML = `<div class="admin-panel">${result.requests.map((r) => `
    <div class="admin-row glass-card" style="flex-direction:column;align-items:flex-start;">
      <div class="admin-row-info">
        <strong>${escapeHtml(r.profiles.full_name)} (@${escapeHtml(r.profiles.username)})</strong>
        <span>${escapeHtml(r.reason)}</span>
      </div>
      <div class="admin-row-actions" style="margin-top:8px;">
        <button class="btn btn-primary btn-sm approve-btn" data-id="${r.id}" data-user="${r.user_id}">Approve</button>
        <button class="btn btn-ghost btn-sm reject-btn" data-id="${r.id}" data-user="${r.user_id}">Reject</button>
      </div>
    </div>`).join('')}</div>`;

  content.querySelectorAll('.approve-btn, .reject-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const approve = btn.classList.contains('approve-btn');
      await reviewVerification(userId, btn.dataset.id, btn.dataset.user, approve);
      renderVerification();
    });
  });
}

async function renderReports() {
  const result = await getOpenReports();
  if (!result.success || !result.reports.length) {
    content.innerHTML = '<div class="admin-panel"><p style="color:var(--cww-text-muted);text-align:center;padding:24px;">No open reports.</p></div>';
    return;
  }
  content.innerHTML = `<div class="admin-panel">${result.reports.map((r) => `
    <div class="admin-row glass-card" style="flex-direction:column;align-items:flex-start;">
      <div class="admin-row-info">
        <strong>${escapeHtml(r.target_type)} reported by @${escapeHtml(r.profiles.username)}</strong>
        <span>${escapeHtml(r.reason)}</span>
      </div>
      <div class="admin-row-actions" style="margin-top:8px;">
        <button class="btn btn-primary btn-sm resolve-btn" data-id="${r.id}">Resolve</button>
        <button class="btn btn-ghost btn-sm dismiss-btn" data-id="${r.id}">Dismiss</button>
      </div>
    </div>`).join('')}</div>`;

  content.querySelectorAll('.resolve-btn, .dismiss-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const resolution = btn.classList.contains('resolve-btn') ? 'resolved' : 'dismissed';
      await resolveReport(userId, btn.dataset.id, resolution);
      renderReports();
    });
  });
}

async function renderAnnouncements() {
  content.innerHTML = `
    <div class="admin-panel">
      <div id="formAlert" class="form-alert" role="alert"></div>
      <div class="input-wrap textarea-wrap"><textarea id="announceText" rows="4" placeholder="Write a platform-wide announcement…"></textarea></div>
      <button class="btn btn-primary" id="sendAnnounceBtn">Send to all users</button>
    </div>
  `;
  document.getElementById('sendAnnounceBtn').addEventListener('click', async () => {
    const text = document.getElementById('announceText').value.trim();
    const alertEl = document.getElementById('formAlert');
    if (!text) return;
    const result = await sendGlobalAnnouncement(userId, text);
    alertEl.textContent = result.success ? 'Announcement sent.' : result.error;
    alertEl.className = `form-alert show ${result.success ? 'success' : ''}`;
  });
}

function render() {
  if (activeTab === 'overview') renderOverview();
  else if (activeTab === 'users') renderUsers();
  else if (activeTab === 'verification') renderVerification();
  else if (activeTab === 'reports') renderReports();
  else renderAnnouncements();
}

render();
