// ==========================================================================
// Validators & Sanitizers
// Reusable across every form in CWW (auth, posts, comments, profile, etc.)
// ==========================================================================

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// 3-20 chars, letters/numbers/underscore, must start with a letter
const USERNAME_RE = /^[a-zA-Z][a-zA-Z0-9_]{2,19}$/;

export function isValidEmail(value) {
  return EMAIL_RE.test(String(value).trim());
}

export function isValidUsername(value) {
  return USERNAME_RE.test(String(value).trim());
}

/**
 * Password policy: min 8 chars, at least one letter and one number.
 * Returns { valid, reason }.
 */
export function checkPasswordStrength(value) {
  const pw = String(value);
  if (pw.length < 8) return { valid: false, reason: 'Must be at least 8 characters.' };
  if (!/[A-Za-z]/.test(pw)) return { valid: false, reason: 'Must include at least one letter.' };
  if (!/[0-9]/.test(pw)) return { valid: false, reason: 'Must include at least one number.' };
  return { valid: true, reason: '' };
}

export function isNonEmpty(value) {
  return String(value ?? '').trim().length > 0;
}

/**
 * Escapes HTML-significant characters. Use this on ANY user-generated text
 * before inserting it into the DOM via innerHTML (bios, post captions,
 * comments, display names). Prefer textContent where possible instead —
 * this is a defense-in-depth fallback, not a substitute for it.
 */
export function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = String(str ?? '');
  return div.innerHTML;
}

/**
 * Attaches a live-validation listener to a form and displays inline errors
 * in <span data-error-for="fieldName"> elements. Returns a validate()
 * function you can call on submit; it returns true only if every rule passes.
 *
 * rules: { fieldName: (value) => '' | 'error message' }
 */
export function createFormValidator(formEl, rules) {
  function showError(field, message) {
    const el = formEl.querySelector(`[data-error-for="${field}"]`);
    if (el) el.textContent = message || '';
    const wrap = formEl.querySelector(`#${field}`)?.closest('.input-wrap');
    if (wrap) wrap.style.borderColor = message ? 'var(--cww-danger)' : '';
  }

  function validateField(field) {
    const input = formEl.querySelector(`[name="${field}"]`);
    if (!input) return true;
    const message = rules[field]?.(input.value) || '';
    showError(field, message);
    return !message;
  }

  Object.keys(rules).forEach((field) => {
    const input = formEl.querySelector(`[name="${field}"]`);
    input?.addEventListener('blur', () => validateField(field));
  });

  function validateAll() {
    return Object.keys(rules)
      .map((field) => validateField(field))
      .every(Boolean);
  }

  return { validateAll, validateField };
}
