import { requireAuth, logoutUser } from '../services/auth.service.js';

await requireAuth('../auth/login.html');

document.querySelectorAll('.toggle-switch[data-key]').forEach((toggle) => {
  toggle.addEventListener('click', () => toggle.classList.toggle('on'));
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await logoutUser();
  window.location.href = '../index.html';
});
