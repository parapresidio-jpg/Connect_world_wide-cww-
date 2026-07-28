import { requireAuth } from '../services/auth.service.js';
import { getFeedPosts, getLikedPostIds, likePost, unlikePost } from '../services/posts.service.js';
import { escapeHtml } from '../utils/validators.js';

const session = await requireAuth('../auth/login.html');
const userId = session.user.id;

const feedList = document.getElementById('feedList');
const emptyState = document.getElementById('emptyState');

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(dateStr).toLocaleDateString();
}

function renderPostCard(post, isLiked) {
  const author = post.profiles || {};
  const name = escapeHtml(author.full_name || 'Unknown');
  const username = escapeHtml(author.username || '');
  const avatarStyle = author.avatar_url
    ? `background-image:url('${escapeHtml(author.avatar_url)}');background-size:cover;`
    : '';

  const mediaHtml = post.media_url
    ? `<div class="post-media">${
        post.media_type === 'video'
          ? `<video src="${escapeHtml(post.media_url)}" controls></video>`
          : `<img src="${escapeHtml(post.media_url)}" alt="Post media" loading="lazy">`
      }</div>`
    : '';

  const captionHtml = post.caption ? `<p class="post-caption">${escapeHtml(post.caption)}</p>` : '';

  return `
    <article class="post-card glass-card" data-post-id="${post.id}">
      <div class="post-card-header">
        <a href="profile.html" class="avatar-sm" style="${avatarStyle}"></a>
        <div class="post-author-info">
          <span class="post-author-name">
            ${name}
            ${author.is_verified ? '<span class="verified-badge">\u2713</span>' : ''}
          </span>
          <span class="post-time">@${username} \u00b7 ${timeAgo(post.created_at)}</span>
        </div>
      </div>
      ${captionHtml}
      ${mediaHtml}
      <div class="post-actions">
        <button class="post-action-btn like-btn ${isLiked ? 'liked' : ''}" data-post-id="${post.id}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="${isLiked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 000-7.8z"/></svg>
          <span class="like-count">${post.like_count}</span>
        </button>
        <a href="post-detail.html?id=${post.id}" class="post-action-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
          <span>${post.comment_count}</span>
        </a>
        <button class="post-action-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v14"/></svg>
          Share
        </button>
      </div>
    </article>
  `;
}

async function loadFeed() {
  feedList.innerHTML = '<p style="text-align:center;color:var(--cww-text-muted);padding:24px;">Loading posts\u2026</p>';

  const result = await getFeedPosts({ limit: 20 });
  if (!result.success) {
    feedList.innerHTML = `<p style="text-align:center;color:var(--cww-text-muted);padding:24px;">Couldn't load the feed. Pull to refresh.</p>`;
    return;
  }

  const posts = result.posts;
  if (!posts.length) {
    feedList.innerHTML = '';
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  const likedIds = await getLikedPostIds(userId, posts.map((p) => p.id));
  feedList.innerHTML = posts.map((post) => renderPostCard(post, likedIds.has(post.id))).join('');

  feedList.querySelectorAll('.like-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const postId = btn.dataset.postId;
      const countEl = btn.querySelector('.like-count');
      const wasLiked = btn.classList.contains('liked');

      btn.classList.toggle('liked');
      btn.querySelector('svg').setAttribute('fill', wasLiked ? 'none' : 'currentColor');
      countEl.textContent = parseInt(countEl.textContent, 10) + (wasLiked ? -1 : 1);

      const action = wasLiked ? unlikePost(postId, userId) : likePost(postId, userId);
      const res = await action;
      if (!res.success) {
        btn.classList.toggle('liked');
        btn.querySelector('svg').setAttribute('fill', wasLiked ? 'currentColor' : 'none');
        countEl.textContent = parseInt(countEl.textContent, 10) + (wasLiked ? 1 : -1);
      }
    });
  });
}

loadFeed();

const tabs = document.querySelectorAll('.feed-tab');
tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');
    if (tab.dataset.tab === 'for-you') loadFeed();
  });
});
