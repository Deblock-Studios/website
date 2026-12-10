/* ═══════════════════════════════════════════════════════════
   DEBLOCK STUDIOS — account.js
   Deblock account (shared Supabase auth, see js/deblock-auth.js)
   on the home page: navbar chip, login / signup, account link.

   Account management lives on the dedicated site:
   https://deblock-studios.vercel.app/account
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var ACCOUNT_URL = 'https://deblock-studios.vercel.app/account';

  var LABELS = {
    fr: {
      signin: 'Se connecter',
      close: 'Fermer',
      needFields: 'Remplis l\u2019email et le mot de passe.',
      shortPass: 'Le mot de passe doit faire au moins 6 caractères.',
      unavailable: 'Le service de compte ne répond pas. Réessaie dans un instant.',
      badCredentials: 'Email ou mot de passe incorrect.',
      unconfirmed: 'Confirme ton email avant de te connecter.',
      exists: 'Un compte existe déjà avec cet email.',
      weak: 'Ce mot de passe est trop faible.',
      rate: 'Trop de tentatives. Réessaie dans un instant.',
      network: 'Connexion impossible. Vérifie ton réseau.',
      banned: 'Ce compte est banni.',
      created: 'Compte créé. Vérifie ton email pour le confirmer.',
      mfaNeedCode: 'Entre un code à 6 chiffres.',
      mfaBadCode: 'Code incorrect. Réessaie.',
      generic: 'Une erreur est survenue. Réessaie.',
    },
    en: {
      signin: 'Sign in',
      close: 'Close',
      needFields: 'Fill in your email and password.',
      shortPass: 'The password needs at least 6 characters.',
      unavailable: 'The account service is not responding. Try again in a moment.',
      badCredentials: 'Wrong email or password.',
      unconfirmed: 'Confirm your email before signing in.',
      exists: 'An account already exists with this email.',
      weak: 'That password is too weak.',
      rate: 'Too many attempts. Try again in a moment.',
      network: 'Cannot connect. Check your network.',
      banned: 'This account is banned.',
      created: 'Account created. Check your email to confirm it.',
      mfaNeedCode: 'Enter a 6-digit code.',
      mfaBadCode: 'Wrong code. Try again.',
      generic: 'Something went wrong. Try again.',
    },
  };

  var modal = document.getElementById('acct-modal');
  var loginForm = document.getElementById('acct-login-form');
  var signupForm = document.getElementById('acct-signup-form');
  var mfaForm = document.getElementById('acct-mfa-form');
  var panels = document.querySelectorAll('[data-acct-panel]');
  var pendingFactor = null;  /* factor id waiting for a code after sign-in */
  var gatePending = false;

  function lang() {
    /* i18n is a global binding (const), not a window property */
    try { return i18n.currentLang === 'en' ? 'en' : 'fr'; } catch (e) { return 'fr'; }
  }
  function t(key) {
    var dict = LABELS[lang()];
    return dict[key] || LABELS.fr[key] || '';
  }
  function auth() {
    return window.Deblock || null;
  }
  function currentUser() {
    var d = auth();
    return d && typeof d.getUser === 'function' ? d.getUser() : null;
  }

  /* ── Rendering ─────────────────────────────────────── */
  function paintChips(user) {
    var name = '';
    var avatarUrl = '';
    if (user) {
      var d = auth();
      name = (d && d.getDisplayName && d.getDisplayName()) || user.email || '';
      avatarUrl = (d && d.getAvatarUrl && d.getAvatarUrl()) || '';
    }

    document.querySelectorAll('[data-acct-name]').forEach(function (el) {
      el.removeAttribute('data-i18n');
      el.textContent = user ? name : t('signin');
    });

    var initial = (name || '?').trim().charAt(0).toUpperCase() || '?';

    document.querySelectorAll('[data-acct-avatar]').forEach(function (el) {
      el.textContent = '';
      if (!user) {
        el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12.4a4.3 4.3 0 1 0 0-8.6 4.3 4.3 0 0 0 0 8.6Zm0 1.8c-3.9 0-7.1 2.1-7.1 4.7V21h14.2v-2.1c0-2.6-3.2-4.7-7.1-4.7Z"/></svg>';
        return;
      }
      if (avatarUrl) {
        var img = document.createElement('img');
        img.alt = '';
        img.src = avatarUrl;
        img.addEventListener('error', function () {
          el.textContent = initial;
        });
        el.appendChild(img);
      } else {
        el.textContent = initial;
      }
    });

    document.body.setAttribute('data-acct', user ? 'in' : 'out');

    var userEl = modal && modal.querySelector('[data-acct-username]');
    var mailEl = modal && modal.querySelector('[data-acct-email]');
    if (userEl) userEl.textContent = name || '—';
    if (mailEl) mailEl.textContent = (user && user.email) || '—';

    document.querySelectorAll('[data-acct-open]').forEach(function (btn) {
      btn.setAttribute('aria-label', user ? name + ' — ' + t('manage') : t('signin'));
      btn.title = user ? name : t('signin');
    });
  }

  function paint() {
    var user = currentUser();
    paintChips(user);

    var want = user ? ((pendingFactor || gatePending) ? 'mfa' : 'in') : 'out';
    panels.forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-acct-panel') !== want;
    });
    if (user) {
      clearMessages();
      showForm('login');
    }
  }

  function showForm(kind) {
    if (!loginForm || !signupForm) return;
    loginForm.hidden = kind !== 'login';
    signupForm.hidden = kind !== 'signup';
    clearMessages();
    var form = kind === 'signup' ? signupForm : loginForm;
    var first = form.querySelector('input');
    if (first && modal && modal.open) setTimeout(function () { try { first.focus(); } catch (e) {} }, 60);
  }

  function clearMessages() {
    document.querySelectorAll('.acct-form [data-acct-error], .acct-form [data-acct-ok]').forEach(function (el) {
      el.hidden = true;
      el.textContent = '';
    });
  }

  function message(form, kind, text) {
    var el = form.querySelector(kind === 'ok' ? '[data-acct-ok]' : '[data-acct-error]');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
  }

  function errorText(err) {
    var code = (err && err.code) || '';
    var msg = String((err && err.message) || '');
    if (code === 'banned') return t('banned');
    if (/invalid login credentials|invalid_credentials/i.test(msg)) return t('badCredentials');
    if (/email not confirmed|not confirmed/i.test(msg)) return t('unconfirmed');
    if (/already registered|user_already_exists/i.test(msg)) return t('exists');
    if (/password/i.test(msg) && /least|weak|characters/i.test(msg)) return t('weak');
    if (/rate limit|too many|over_email_send_rate/i.test(msg)) return t('rate');
    if (/fetch|network|failed to fetch/i.test(msg)) return t('network');
    return t('generic');
  }

  /* ── Dialog open / close ───────────────────────────── */
  var scrollLock = '';

  function openDialog(kind) {
    if (!modal) return;
    paint();
    if (!currentUser() && kind) showForm(kind);
    if (!modal.open) {
      scrollLock = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      if (typeof modal.showModal === 'function') modal.showModal();
      else modal.setAttribute('open', '');
      setTimeout(function () {
        var input = modal.querySelector('input');
        if (input && !currentUser()) { try { input.focus(); } catch (e) {} }
      }, 80);
    }
  }

  function closeDialog() {
    if (!modal || !modal.open) return;
    if (typeof modal.close === 'function') modal.close();
    else modal.removeAttribute('open');
    document.documentElement.style.overflow = scrollLock;
    var btn = document.querySelector('[data-acct-open]');
    if (btn) { try { btn.focus(); } catch (e) {} }
  }

  if (modal) {
    modal.addEventListener('close', function () {
      document.documentElement.style.overflow = scrollLock;
    });
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeDialog();
    });
  }

  /* Close the mobile drawer, then open the dialog */
  function closeDrawer() {
    var drawer = document.getElementById('drawer');
    if (!drawer || !drawer.classList.contains('open')) return;
    var burger = document.getElementById('nav-burger');
    if (burger) burger.click();
  }

  /* ── Form submit ───────────────────────────────────── */
  function setBusy(form, busy) {
    var btn = form.querySelector('button[type="submit"]');
    if (!btn) return;
    btn.disabled = busy;
    form.setAttribute('aria-busy', busy ? 'true' : 'false');
  }

  function handleSubmit(form, kind) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var email = String(data.get('email') || '').trim();
      var password = String(data.get('password') || '');
      var pseudo = String(data.get('pseudo') || '').trim();

      clearMessages();

      if (!email || !password) return message(form, 'err', t('needFields'));
      if (kind === 'signup' && password.length < 6) return message(form, 'err', t('shortPass'));

      var d = auth();
      if (!d || typeof d.login !== 'function') return message(form, 'err', t('unavailable'));

      setBusy(form, true);
      try {
        if (d.ready) await d.ready();
        if (kind === 'signup') {
          var res = await d.signUp(email, password, pseudo || email.split('@')[0], ACCOUNT_URL);
          if (res && res.session) {
            form.reset();
            paint();
          } else {
            message(form, 'ok', t('created'));
          }
        } else {
          await d.login(email, password);
          form.reset();
          await gate();
          paint();
        }
      } catch (err) {
        message(form, 'err', errorText(err));
      } finally {
        setBusy(form, false);
      }
    });
  }

  /* ── Two-step verification after sign-in ────────────── */
  async function gate() {
    var api = window.DeblockMFA;
    gatePending = true;
    pendingFactor = null;
    if (!api) { gatePending = false; return false; }
    try {
      var res = await api.gate();
      pendingFactor = res.needs ? res.factorId : null;
    } catch (e) {
      pendingFactor = null;
    }
    gatePending = false;
    return !!pendingFactor;
  }

  if (mfaForm) {
    mfaForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearMessages();
      var code = String(new FormData(mfaForm).get('code') || '').replace(/\s+/g, '');
      if (!/^\d{6}$/.test(code)) return message(mfaForm, 'err', t('mfaNeedCode'));
      var api = window.DeblockMFA;
      if (!api || !pendingFactor) return message(mfaForm, 'err', t('generic'));

      setBusy(mfaForm, true);
      try {
        await api.verify(pendingFactor, code);
        pendingFactor = null;
        mfaForm.reset();
        paint();
      } catch (err) {
        message(mfaForm, 'err', /invalid/i.test(String((err && err.message) || '')) ? t('mfaBadCode') : t('generic'));
      } finally {
        setBusy(mfaForm, false);
      }
    });
  }

  /* ── Delegated events ──────────────────────────────── */
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;

    if (e.target.closest('[data-acct-open]')) {
      e.preventDefault();
      closeDrawer();
      openDialog();
      return;
    }

    if (e.target.closest('[data-acct-close]')) {
      closeDialog();
      return;
    }

    var modeBtn = e.target.closest('[data-acct-mode]');
    if (modeBtn) {
      showForm(modeBtn.getAttribute('data-acct-mode'));
      return;
    }

    if (e.target.closest('[data-acct-logout]')) {
      var d = auth();
      var logoutBtn = e.target.closest('[data-acct-logout]');
      logoutBtn.disabled = true;
      pendingFactor = null;
      Promise.resolve(d && d.logout ? d.logout() : null)
        .then(function () {
          clearMessages();
          paint();
        })
        .catch(function (err) {
          message(loginForm, 'err', errorText(err));
        })
        .finally(function () { logoutBtn.disabled = false; });
    }
  });

  /* Close on Escape is native; keep the scroll lock in sync anyway */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal && modal.open) closeDialog();
  });

  /* ── Boot ──────────────────────────────────────────── */
  function boot() {
    if (!modal) return;

    if (loginForm) handleSubmit(loginForm, 'login');
    if (signupForm) handleSubmit(signupForm, 'signup');

    var d = auth();
    if (d) {
      if (typeof d.onAuthStateChanged === 'function') d.onAuthStateChanged(function () { paint(); });
      if (typeof d.onBanStateChanged === 'function') {
        d.onBanStateChanged(function (ban) {
          paint();
          if (ban && loginForm) {
            var errEl = loginForm.querySelector('[data-acct-error]');
            if (errEl) { errEl.textContent = t('banned'); errEl.hidden = false; }
          }
        });
      }
      if (typeof d.ready === 'function') d.ready().then(paint, paint);
    }
    paint();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* Re-localise the dynamic labels after a language switch */
  var previousLangChange = window.onLangChange;
  window.onLangChange = function () {
    if (typeof previousLangChange === 'function') previousLangChange();
    var closeBtn = modal && modal.querySelector('[data-acct-close]');
    if (closeBtn) closeBtn.setAttribute('aria-label', t('close'));
    paint();
  };

  /* Expose the account URL for other scripts if needed */
  window.DeblockAccount = { url: ACCOUNT_URL, open: openDialog, close: closeDialog };
})();
