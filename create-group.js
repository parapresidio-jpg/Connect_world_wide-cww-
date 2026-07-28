import { requireAuth } from '../services/auth.service.js';
import { createGroup } from '../services/groups.service.js';
import { createCommunity } from '../services/communities.service.js';

const session = await requireAuth('../auth/login.html');
const userId = session.user.id;

let entityType = 'group';
document.querySelectorAll('.discover-tabs .feed-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.discover-tabs .feed-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    entityType = tab.dataset.type;
  });
});

const form = document.getElementById('createForm');
const formAlert = document.getElementById('formAlert');
const createBtn = document.getElementById('createBtn');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('entityName').value.trim();
  const description = document.getElementById('entityDesc').value.trim();
  const isPrivate = document.getElementById('isPrivate').checked;

  if (!name) return;

  createBtn.disabled = true;
  createBtn.textContent = 'Creating…';

  const result = entityType === 'group'
    ? await createGroup({ name, description, creatorId: userId, isPrivate })
    : await createCommunity({ name, description, creatorId: userId, isPrivate });

  if (!result.success) {
    formAlert.textContent = result.error;
    formAlert.className = 'form-alert show';
    createBtn.disabled = false;
    createBtn.textContent = 'Create';
    return;
  }

  window.location.href = entityType === 'group' ? `group-detail.html?id=${result.group.id}` : `community-detail.html?id=${result.community.id}`;
});
