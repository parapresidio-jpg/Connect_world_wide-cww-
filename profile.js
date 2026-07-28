import { requireAuth } from '../services/auth.service.js';
import { getProfileById } from '../services/profile.service.js';
import { getFeedPosts, getPostCount } from '../services/posts.service.js';
import { escapeHtml } from '../utils/validators.js';

const session = await requireAuth('../auth/login.html');
const userId = session.user.id;

const result = await getProfileById(userId);

if (!result.success) {
  document.getElementById('profileName').textContent = 'Could not load profile';
  console.error(result.error);
} else {
  const p = result.profile;

  document.getElementById('profileName').textContent = p.full_name;
  document.getElementById('profileUsername').textContent = `@${p.username}`;
  document.getElementById('profileBio').textContent = p.bio || '';

  if (p.is_verified) {
    document.getElementById('verifiedBadge').hidden = false;
  }

  if (p.avatar_url) {
    document.getElementById('profileAvatar').style.backgroundImage = `url('${escapeHtml(p.avatar_url)}')`;
    document.getElementById('profileAvatar').style.backgroundSize = 'cover';
  }
  if (p.cover_url) {
    document.getElementById('coverPhoto').style.backgroundImage = `url('${escapeHtml(p.cover_url)}')`;
  }

  const postCount = await getPostCount(userId);
  document.getElementById('statPosts').textContent = postCount;
  // Follower/following counts land once the follows table exists.
}

// Load this user's own posts into the Posts tab
const emptyState = document.querySelector('.empty-state');
const postsResult = await getFeedPosts({ authorId: userId, limit: 30 });

if (postsResult.success && postsResult.posts.length) {
  emptyState.hidden = true;
  const grid = document.createElement('div');
  grid.className = 'profile-post-grid';
  grid.innerHTML = postsResult.posts
    .map((post) => {
      if (post.media_url) {
        return `<a href="post-detail.html?id=${post.id}" class="grid-tile" style="background-image:url('${escapeHtml(post.media_url)}')"></a>`;
      }
      return `<a href="post-detail.html?id=${post.id}" class="grid-tile grid-tile-text"><span>${escapeHtml((post.caption || '').slice(0, 60))}</span></a>`;
    })
    .join('');
  emptyState.insertAdjacentElement('afterend', grid);
}

// Tab switching (visual only until Media/Likes queries are wired up)
const tabs = document.querySelectorAll('.profile-tabs .feed-tab');
tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');
  });
});
