import { requireAuth } from '../services/auth.service.js';

await requireAuth('../auth/login.html');

const params = new URLSearchParams(window.location.search);
const callType = params.get('type') || 'voice';

document.getElementById('callTitle').textContent = callType === 'video' ? 'Video Call' : 'Voice Call';
if (callType === 'video') document.getElementById('cameraBtn').hidden = false;

// Simulated ringing -> connected state, since live media isn't wired up yet (see note on screen).
setTimeout(() => {
  const statusEl = document.getElementById('callStatus');
  if (statusEl) statusEl.textContent = 'Connected';
}, 2000);

document.getElementById('muteBtn').addEventListener('click', (e) => e.currentTarget.classList.toggle('liked'));
document.getElementById('speakerBtn').addEventListener('click', (e) => e.currentTarget.classList.toggle('liked'));
document.getElementById('endBtn').addEventListener('click', () => window.history.back());
