import { requestPasswordReset } from '../services/auth.service.js';
import { isValidEmail, createFormValidator } from '../utils/validators.js';

const form = document.getElementById('forgotForm');
const alertBox = document.getElementById('formAlert');
const resetBtn = document.getElementById('resetBtn');

const { validateAll } = createFormValidator(form, {
  email: (v) => (!isValidEmail(v) ? 'Enter a valid email address.' : ''),
});

function showAlert(message, type = 'error') {
  alertBox.textContent = message;
  alertBox.className = `form-alert show ${type === 'success' ? 'success' : ''}`;
}

function setLoading(isLoading) {
  resetBtn.disabled = isLoading;
  resetBtn.innerHTML = isLoading
    ? '<span class="spinner"></span>'
    : '<span class="btn-label">Send reset link</span>';
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  alertBox.className = 'form-alert';

  if (!validateAll()) return;

  const email = form.email.value.trim();
  setLoading(true);
  const result = await requestPasswordReset(email);
  setLoading(false);

  if (!result.success) {
    showAlert(result.error);
    return;
  }

  showAlert('If an account exists for that email, a reset link is on its way.', 'success');
  form.reset();
});
