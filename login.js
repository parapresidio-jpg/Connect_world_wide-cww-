import { loginUser } from '../services/auth.service.js';
import { isValidEmail, isNonEmpty, createFormValidator } from '../utils/validators.js';

const form = document.getElementById('loginForm');
const alertBox = document.getElementById('formAlert');
const loginBtn = document.getElementById('loginBtn');
const toggleBtn = document.getElementById('togglePassword');
const passwordInput = document.getElementById('password');

const { validateAll } = createFormValidator(form, {
  email: (v) => (!isValidEmail(v) ? 'Enter a valid email address.' : ''),
  password: (v) => (!isNonEmpty(v) ? 'Enter your password.' : ''),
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
  loginBtn.disabled = isLoading;
  loginBtn.innerHTML = isLoading
    ? '<span class="spinner"></span>'
    : '<span class="btn-label">Log in</span>';
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  alertBox.className = 'form-alert';

  if (!validateAll()) return;

  const email = form.email.value.trim();
  const password = form.password.value;
  const rememberMe = form.rememberMe.checked;

  setLoading(true);
  const result = await loginUser({ email, password, rememberMe });
  setLoading(false);

  if (!result.success) {
    showAlert(result.error);
    return;
  }

  window.location.href = '../pages/home.html';
});
