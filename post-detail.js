import { requireAuth } from '../services/auth.service.js';
import {
  getPostById,
  getComments,
  addComment,
  getLikedPostIds,
  likePost,
  unlikePost,
} from '../services/posts.service.js';
import { escapeHtml } from '../utils/validators.js';

const session = await requireAuth('../auth/login.html');
const userId = session.user.id;

const params = new URLSearchParams(window.location.search);
const postId = params.get('id');

const postContainer = document.getElementById('postContainer');
const commentList = document.getElementById('commentList');
const commentInput = document.getElementById('commentInput');
const commentSendBtn = document.getElementById('commentSendBtn');

if (!postId) {
  postContainer.innerHTML = '<p style="padding:24px;text-align:center;color:var(--cww-text-muted);">Post not found.</p>';
} else {
  await loadPost();
  await loadComments();
}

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

async function loadPost() {
  const result = await getPostById(postId);
  if (!result.success) {
    postContainer.innerHTML = '<p style="padding:24px;text-align:center;color:var(--cww-text-muted);">Post not found.</p>';
    return;
  }
  const post = result.post;
  const author = post.profiles || {};
  const likedIds = await getLikedPostIds(userId, [post.id]);
  const isLiked = likedIds.has(post.id);

  const mediaHtml = post.media_url
    ? `<div class="post-media">${
        post.media_type === 'video'
          ? `<video src="${escapeHtml(post.media_url)}" controls></video>`
          : `<img src="${escapeHtml(post.media_url)}" alt="Post media">`
      }</div>`
    : '';

  postContainer.innerHTML = `
    <article class="post-card" data-post-id="${post.id}">
      <div class="post-card-header">
        <div class="avatar-sm" style="${author.avatar_url ? `background-image:url('${escapeHtml(author.avatar_url)}');background-size:cover;` : ''}"></div>
        <div class="post-author-info">
          <span class="post-author-name">${escapeHtml(author.full_name || 'Unknown')}</span>
          <span class="post-time">@${escapeHtml(author.username || '')} \u00b7 ${timeAgo(post.created_at)}</span>
        </div>
      </div>
      ${post.caption ? `<p class="post-caption">${escapeHtml(post.caption)}</p>` : ''}
      ${mediaHtml}
      <div class="post-actions">
        <button class="post-action-btn like-btn ${isLiked ? 'liked' : ''}" data-post-id="${post.id}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="${isLiked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 000-7.8z"/></svg>
          <span class="like-count">${post.like_count}</span>
        </button>
        <span class="post-action-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
          <span>${post.comment_count}</span>
        </span>
      </div>
    </article>
  `;

  postContainer.querySelector('.like-btn').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const countEl = btn.querySelector('.like-count');
    const wasLiked = btn.classList.contains('liked');

    btn.classList.toggle('liked');
    btn.querySelector('svg').setAttribute('fill', wasLiked ? 'none' : 'currentColor');
    countEl.textContent = parseInt(countEl.textContent, 10) + (wasLiked ? -1 : 1);

    const action = wasLiked ? unlikePost(postId, userId) : likePost(postId, userId);
    await action;
  });
}

async function loadComments() {
  const result = await getComments(postId);
  if (!result.success || !result.comments.length) {
    commentList.innerHTML = '<p style="text-align:center;color:var(--cww-text-muted);padding:16px;">No comments yet. Be the first to say something.</p>';
    return;
  }

  commentList.innerHTML = result.comments
    .map((c) => {
      const author = c.profiles || {};
      return `
        <div class="comment-row">
          <div class="avatar-sm" style="${author.avatar_url ? `background-image:url('${escapeHtml(author.avatar_url)}');background-size:cover;` : ''}"></div>
          <div class="comment-body">
            <span class="comment-author">${escapeHtml(author.full_name || 'Unknown')}</span>
            <p class="comment-text">${escapeHtml(c.content)}</p>
            <span class="comment-time">${timeAgo(c.created_at)}</span>
          </div>
        </div>
      `;
    })
    .join('');
}

commentSendBtn.addEventListener('click', async () => {
  const content = commentInput.value.trim();
  if (!content) return;

  commentSendBtn.disabled = true;
  const result = await addComment({ postId, authorId: userId, content });
  commentSendBtn.disabled = false;

  if (result.success) {
    commentInput.value = '';
    await loadComments();
  }
});

commentInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') commentSendBtn.click();
});
