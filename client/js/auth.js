// Auth page logic — Login & Signup
document.addEventListener('DOMContentLoaded', () => {
  // If already logged in, redirect to dashboard
  if (API.getToken()) {
    window.location.href = '/dashboard.html';
    return;
  }

  const loginTab = document.getElementById('tab-login');
  const signupTab = document.getElementById('tab-signup');
  const loginForm = document.getElementById('form-login');
  const signupForm = document.getElementById('form-signup');

  // Tab switching
  loginTab.addEventListener('click', () => {
    loginTab.classList.add('active');
    signupTab.classList.remove('active');
    loginForm.classList.remove('hidden');
    signupForm.classList.add('hidden');
  });

  signupTab.addEventListener('click', () => {
    signupTab.classList.add('active');
    loginTab.classList.remove('active');
    signupForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
  });

  // Login handler
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = loginForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Signing in...';

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const res = await API.post('/auth/login', { email, password });

    if (res.success) {
      API.setToken(res.data.token);
      API.setUser(res.data.user);
      App.showToast('Welcome back!', 'success');
      setTimeout(() => window.location.href = '/dashboard.html', 500);
    } else {
      App.showToast(res.message || 'Login failed', 'error');
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  });

  // Signup handler
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = signupForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Creating account...';

    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const role = document.getElementById('signup-role').value;

    const res = await API.post('/auth/signup', { name, email, password, role });

    if (res.success) {
      API.setToken(res.data.token);
      API.setUser(res.data.user);
      App.showToast('Account created!', 'success');
      setTimeout(() => window.location.href = '/dashboard.html', 500);
    } else {
      App.showToast(res.message || 'Signup failed', 'error');
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  });
});
