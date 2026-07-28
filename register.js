import { registerUser } from '../services/auth.service.js';
import {
  isValidEmail,
  isValidUsername,
  isNonEmpty,
  checkPasswordStrength,
  createFormValidator,
} from '../utils/validators.js';

const form = document.getElementById('registerForm');
const alertBox = document.getElementById('formAlert');
const registerBtn = document.getElementById('registerBtn');
const toggleBtn = document.getElementById('togglePassword');
const passwordInput = document.getElementById('password');

const { validateAll } = createFormValidator(form, {
  fullName: (v) => (!isNonEmpty(v) ? 'Enter your full name.' : ''),
  username: (v) =>
    !isValidUsername(v) ? '3-20 characters, start with a letter, letters/numbers/underscore only.' : '',
  email: (v) => (!isValidEmail(v) ? 'Enter a valid email address.' : ''),
  password: (v) => checkPasswordStrength(v).reason,
});

toggleBtn.addEventListener('click', () => {
  const isHidden = passwordInput.type === 'password';
  passwordInput.type = isHidden ? 'text' : 'password';
  toggleBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
});

function showAlert(message, type = 'error') {
  alertBox.textContent = message;
  alertBox.className = `form-alert show ${type === 'success' ? 'success' : ''}`;
}

function setLoading(isLoading) {
  registerBtn.disabled = isLoading;
  registerBtn.innerHTML = isLoading
    ? '<span class="spinner"></span>'
    : '<span class="btn-label">Create account</span>';
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  alertBox.className = 'form-alert';

  if (!validateAll()) return;

  if (!form.agreeTerms.checked) {
    showAlert('Please agree to the Terms of Service and Privacy Policy to continue.');
    return;
  }

  const payload = {
    fullName: form.fullName.value.trim(),
    username: form.username.value.trim(),
    email: form.email.value.trim(),
    password: form.password.value,
  };

  setLoading(true);
  const result = await registerUser(payload);
  setLoading(false);

  if (!result.success) {
    showAlert(result.error);
    return;
  }

  showAlert('Account created! Check your email to verify before logging in.', 'success');
  form.reset();
  setTimeout(() => (window.location.href = 'login.html'), 2200);
});
