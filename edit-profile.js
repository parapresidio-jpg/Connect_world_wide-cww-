import { requireAuth } from '../services/auth.service.js';
import { getProfileById, updateProfile, uploadProfileImage } from '../services/profile.service.js';
import { isNonEmpty } from '../utils/validators.js';

const session = await requireAuth('../auth/login.html');
const userId = session.user.id;

const saveBtn = document.getElementById('saveBtn');
const formAlert = document.getElementById('formAlert');
const fullNameInput = document.getElementById('fullName');
const usernameInput = document.getElementById('username');
const bioInput = document.getElementById('bio');
const bioCount = document.getElementById('bioCount');
const avatarPreview = document.getElementById('avatarPreview');
const coverPreview = document.getElementById('coverPreview');
const avatarInput = document.getElementById('avatarInput');
const coverInput = document.getElementById('coverInput');

let pendingAvatarFile = null;
let pendingCoverFile = null;
let currentAvatarUrl = null;
let currentCoverUrl = null;

function showAlert(message, type = 'error') {
  formAlert.textContent = message;
  formAlert.className = `form-alert show ${type === 'success' ? 'success' : ''}`;
}

// --- Load current profile ---
const result = await getProfileById(userId);
if (result.success) {
  const p = result.profile;
  fullNameInput.value = p.full_name || '';
  usernameInput.value = p.username || '';
  bioInput.value = p.bio || '';
  bioCount.textContent = `${bioInput.value.length} / 160`;
  currentAvatarUrl = p.avatar_url;
  currentCoverUrl = p.cover_url;
  if (currentAvatarUrl) {
    avatarPreview.style.backgroundImage = `url('${currentAvatarUrl}')`;
  }
  if (currentCoverUrl) {
    coverPreview.style.backgroundImage = `url('${currentCoverUrl}')`;
  }
} else {
  showAlert('Could not load your profile. Try again.');
}

bioInput.addEventListener('input', () => {
  bioCount.textContent = `${bioInput.value.length} / 160`;
});

// --- Image pickers ---
document.getElementById('avatarEditBtn').addEventListener('click', () => avatarInput.click());
document.getElementById('coverEditBtn').addEventListener('click', () => coverInput.click());

avatarInput.addEventListener('change', () => {
  const file = avatarInput.files[0];
  if (!file) return;
  pendingAvatarFile = file;
  avatarPreview.style.backgroundImage = `url('${URL.createObjectURL(file)}')`;
});

coverInput.addEventListener('change', () => {
  const file = coverInput.files[0];
  if (!file) return;
  pendingCoverFile = file;
  coverPreview.style.backgroundImage = `url('${URL.createObjectURL(file)}')`;
});

// --- Save ---
saveBtn.addEventListener('click', async () => {
  formAlert.className = 'form-alert';

  if (!isNonEmpty(fullNameInput.value)) {
    showAlert('Full name cannot be empty.');
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';

  try {
    let avatarUrl = currentAvatarUrl;
    let coverUrl = currentCoverUrl;

    if (pendingAvatarFile) {
      const up = await uploadProfileImage(userId, pendingAvatarFile, 'avatar');
      if (!up.success) throw new Error(up.error);
      avatarUrl = up.url;
    }

    if (pendingCoverFile) {
      const up = await uploadProfileImage(userId, pendingCoverFile, 'cover');
      if (!up.success) throw new Error(up.error);
      coverUrl = up.url;
    }

    const updateResult = await updateProfile(userId, {
      fullName: fullNameInput.value.trim(),
      bio: bioInput.value.trim(),
      avatarUrl,
      coverUrl,
    });

    if (!updateResult.success) throw new Error(updateResult.error);

    window.location.href = 'profile.html';
  } catch (err) {
    showAlert(err.message || 'Something went wrong saving your profile.');
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save';
  }
});
