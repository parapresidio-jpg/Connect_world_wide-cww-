import { requireAuth } from '../services/auth.service.js';
import { submitVerificationRequest, getMyVerificationStatus } from '../services/verification.service.js';

const session = await requireAuth('../auth/login.html');
const userId = session.user.id;

const form = document.getElementById('verifyForm');
const formAlert = document.getElementById('formAlert');
const submitBtn = document.getElementById('submitBtn');

const status = await getMyVerificationStatus(userId);
if (status?.status === 'pending') {
  formAlert.textContent = 'Your verification request is pending review.';
  formAlert.className = 'form-alert show success';
  submitBtn.disabled = true;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const reason = document.getElementById('reason').value.trim();
  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting…';

  const result = await submitVerificationRequest(userId, reason);
  if (!result.success) {
    formAlert.textContent = result.error;
    formAlert.className = 'form-alert show';
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Request';
    return;
  }
  formAlert.textContent = 'Request submitted! We\u2019ll review it soon.';
  formAlert.className = 'form-alert show success';
  submitBtn.textContent = 'Submitted';
});
