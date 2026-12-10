/* ═══════════════════════════════════════════════════════════
   DEBLOCK STUDIOS — account-page.js
   Page /account : connexion, profil, email, mot de passe.
   Auth partagée via js/deblock-auth.js (Supabase).
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var LABELS = {
    fr: {
      needFields: 'Remplis l\u2019email et le mot de passe.',
      shortPass: 'Le mot de passe doit faire au moins 6 caractères.',
      needEmail: 'Indique une adresse email valide.',
      needName: 'Indique un pseudo.',
      unavailable: 'Le service de compte ne répond pas. Réessaie dans un instant.',
      badCredentials: 'Email ou mot de passe incorrect.',
      unconfirmed: 'Confirme ton email avant de te connecter.',
      exists: 'Un compte existe déjà avec cet email.',
      weak: 'Ce mot de passe est trop faible.',
      rate: 'Trop de tentatives. Réessaie dans un instant.',
      network: 'Connexion impossible. Vérifie ton réseau.',
      banned: 'Ce compte est banni.',
      created: 'Compte créé. Vérifie ton email pour le confirmer.',
      photoPick: 'Changer la photo de profil',
      photoType: 'Choisis une image JPG, PNG ou WebP.',
      photoTooBig: 'Cette image est trop lourde (12 Mo maximum).',
      photoSending: 'Envoi de la photo…',
      photoSaved: 'Photo de profil mise à jour.',
      photoFailed: 'Impossible d\'envoyer la photo. Réessaie ou choisis une autre image.',
      profileSaved: 'Profil mis à jour.',
      emailSaved: 'Un email de confirmation est parti à la nouvelle adresse.',
      passwordSaved: 'Mot de passe mis à jour.',
      discordNotEnabled: 'Le lien Discord n\'est pas encore activé. Réessaie plus tard.',
      discordCanceled: 'Lien Discord annulé.',
      discordFailed: 'Impossible de lier Discord. Réessaie.',
      discordUnlinked: 'Discord délié du compte.',
      discordUnlinkFailed: 'Impossible de délier Discord.',
      discordUnlinkConfirm: 'Délier ton compte Discord ?',
      discordManualLinking: 'Le lien manuel est désactivé. Dans Supabase : Authentication → Settings → active « Allow manual linking » (Link accounts).',
      discordAlreadyLinked: 'Ce compte Discord est déjà lié à un autre compte Deblock.',
      discordNeedLogin: 'Ta session a expiré. Reconnecte-toi puis réessaie.',
      mfaNeedCode: 'Entre un code à 6 chiffres.',
      mfaBadCode: 'Code incorrect. Vérifie l\u2019heure de ton téléphone et réessaie.',
      mfaError: 'La 2FA ne répond pas. Réessaie dans un instant.',
      mfaSetupFailed: 'Impossible de préparer la 2FA. Réessaie.',
      mfaActive: '2FA activée. Un code sera demandé à chaque connexion.',
      mfaDisabled: '2FA désactivée.',
      mfaSince: 'Activée le ',
      generic: 'Une erreur est survenue. Réessaie.',
    },
    en: {
      needFields: 'Fill in your email and password.',
      shortPass: 'The password needs at least 6 characters.',
      needEmail: 'Enter a valid email address.',
      needName: 'Enter a display name.',
      unavailable: 'The account service is not responding. Try again in a moment.',
      badCredentials: 'Wrong email or password.',
      unconfirmed: 'Confirm your email before signing in.',
      exists: 'An account already exists with this email.',
      weak: 'That password is too weak.',
      rate: 'Too many attempts. Try again in a moment.',
      network: 'Cannot connect. Check your network.',
      banned: 'This account is banned.',
      created: 'Account created. Check your email to confirm it.',
      photoPick: 'Change profile picture',
      photoType: 'Pick a JPG, PNG or WebP image.',
      photoTooBig: 'That image is too large (12 MB maximum).',
      photoSending: 'Uploading the picture…',
      photoSaved: 'Profile picture updated.',
      photoFailed: 'Could not upload the picture. Try again or pick another image.',
      profileSaved: 'Profile updated.',
      emailSaved: 'A confirmation email was sent to the new address.',
      passwordSaved: 'Password updated.',
      discordNotEnabled: 'The Discord link is not enabled yet. Try again later.',
      discordCanceled: 'Discord link cancelled.',
      discordFailed: 'Could not link Discord. Try again.',
      discordUnlinked: 'Discord unlinked from the account.',
      discordUnlinkFailed: 'Could not unlink Discord.',
      discordUnlinkConfirm: 'Unlink your Discord account?',
      discordManualLinking: 'Manual linking is off. In Supabase: Authentication → Settings → turn on "Allow manual linking".',
      discordAlreadyLinked: 'This Discord account is already linked to another Deblock account.',
      discordNeedLogin: 'Your session expired. Sign in again and retry.',
      mfaNeedCode: 'Enter a 6-digit code.',
      mfaBadCode: 'Wrong code. Check your phone clock and try again.',
      mfaError: 'Two-step verification is not responding. Try again in a moment.',
      mfaSetupFailed: 'Could not start 2FA. Try again.',
      mfaActive: '2FA is on. A code is asked at each sign-in.',
      mfaDisabled: '2FA is off.',
      mfaSince: 'Turned on ',
      generic: 'Something went wrong. Try again.',
    },
  };

  function lang() {
    /* i18n is a global binding (const), not a window property */
    try { return i18n.currentLang === 'en' ? 'en' : 'fr'; } catch (e) { return 'fr'; }
  }
  function t(key) {
    var dict = LABELS[lang()];
    return dict[key] || LABELS.fr[key] || '';
  }
  function auth() { return window.Deblock || null; }
  function currentUser() {
    var d = auth();
    return d && typeof d.getUser === 'function' ? d.getUser() : null;
  }

  var panels = document.querySelectorAll('[data-page-panel]');
  var loginForm = document.getElementById('page-login');
  var signupForm = document.getElementById('page-signup');
  var profileForm = document.getElementById('page-profile');
  var emailForm = document.getElementById('page-email');
  var passForm = document.getElementById('page-password');
  var pickBtn = document.querySelector('[data-avatar-pick]');
  var avatarInput = document.querySelector('[data-avatar-input]');
  var discordLinkBtn = document.querySelector('[data-discord-link]');
  var discordUnlinkBtn = document.querySelector('[data-discord-unlink]');
  var discordLinked = document.querySelector('[data-discord-linked]');
  var discordBadge = document.querySelector('[data-discord-badge]');
  var mfaSetupForm = document.getElementById('page-mfa-verify');
  var mfaLoginForm = document.getElementById('page-mfa-login');
  var mfaOffForm = document.getElementById('page-mfa-off');
  var mfaStartBtn = document.querySelector('[data-mfa-start]');
  var mfaCancelBtn = document.querySelector('[data-mfa-cancel]');
  var mfaBadge = document.querySelector('[data-mfa-badge]');
  var pendingFactor = null;   /* factor id waiting for a code after sign-in */
  var setupFactor = null;     /* factor id created by the set-up flow */
  var activeFactor = null;    /* verified factor id */
  var gatePending = false;

  function showPanel(kind) {
    panels.forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-page-panel') !== kind;
    });
  }

  function clearMessages(form) {
    if (!form) return;
    form.querySelectorAll('[data-msg]').forEach(function (el) {
      el.hidden = true;
      el.textContent = '';
    });
  }

  function showMessage(form, kind, text) {
    if (!form) return;
    var el = form.querySelector('[data-msg="' + kind + '"]');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
  }

  function setBusy(form, busy) {
    var btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = busy;
    form.setAttribute('aria-busy', busy ? 'true' : 'false');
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

  /* ── Painting ──────────────────────────────────────── */
  function paintAvatar(user) {
    var el = document.querySelector('[data-page-avatar]');
    if (!el) return;
    var d = auth();
    var name = (d && d.getDisplayName && d.getDisplayName()) || (user && user.email) || '';
    var url = (user && d && d.getAvatarUrl && d.getAvatarUrl()) || '';
    var initial = (name || '?').trim().charAt(0).toUpperCase() || '?';

    el.textContent = '';
    if (!user) return;
    if (url) {
      var img = document.createElement('img');
      img.alt = '';
      img.src = url;
      img.addEventListener('error', function () { el.textContent = initial; });
      el.appendChild(img);
    } else {
      el.textContent = initial;
    }
  }

  function paint() {
    var d = auth();
    var user = currentUser();

    if (!user) {
      pendingFactor = null;
      gatePending = false;
      showPanel('out');
      paintAvatar(null);
      paintDiscord();
      return;
    }

    if (gatePending) {
      showPanel('loading');
      return;
    }
    if (pendingFactor) {
      showPanel('mfa');
      return;
    }

    showPanel('in');
    paintAvatar(user);

    var name = (d && d.getDisplayName && d.getDisplayName()) || user.email || '';
    var nameEl = document.querySelector('[data-page-name]');
    var mailEl = document.querySelector('[data-page-email]');
    if (nameEl) nameEl.textContent = name || '—';
    if (mailEl) mailEl.textContent = user.email || '—';

    var meta = user.user_metadata || {};
    if (profileForm) {
      var pseudoInput = profileForm.querySelector('input[name="pseudo"]');
      if (pseudoInput && !pseudoInput.dataset.touched) {
        pseudoInput.value = meta.display_name || meta.username || '';
      }
    }

    if (pickBtn) {
      pickBtn.setAttribute('aria-label', t('photoPick'));
      pickBtn.title = t('photoPick');
    }
    if (emailForm) {
      var mailInput = emailForm.querySelector('input[name="email"]');
      if (mailInput) mailInput.value = user.email || '';
    }

    paintMfa();
    paintDiscord();
  }

  /* ── Discord link ──────────────────────────────────── */
  function discord() {
    return window.DeblockDiscord || null;
  }

  function discordMessage(kind, text) {
    document.querySelectorAll('[data-discord-msg]').forEach(function (el) {
      el.hidden = true;
      el.textContent = '';
    });
    discordDetail('');
    if (!text) return;
    var el = document.querySelector('[data-discord-msg="' + kind + '"]');
    if (el) {
      el.textContent = text;
      el.hidden = false;
    }
  }

  function discordErrorText(err) {
    var msg = String((err && err.message) || '');
    var code = String((err && err.code) || '');
    var all = code + ' ' + msg;
    if (/manual[ _]linking/i.test(all)) return t('discordManualLinking');
    if (/identity_already_exists|already linked|already exists/i.test(all)) return t('discordAlreadyLinked');
    if (/identity_not_found|not found/i.test(code)) return t('discordFailed');
    if (/access_denied|denied|cancel/i.test(all)) return t('discordCanceled');
    if (/link-unsupported|auth-unavailable|unsupported provider|provider is not enabled/i.test(all)) return t('discordNotEnabled');
    if (/session|jwt|not authenticated|auth session missing/i.test(all)) return t('discordNeedLogin');
    return t('discordFailed');
  }

  function discordDetail(text) {
    var el = document.querySelector('[data-discord-detail]');
    if (!el) return;
    el.textContent = text || '';
    el.hidden = !text;
  }

  function paintDiscord() {
    var api = discord();
    if (!api) return;

    var identity = api.getIdentity(currentUser());
    var info = identity ? api.getProfile(identity) : null;

    if (discordLinked) discordLinked.hidden = !identity;
    if (discordLinkBtn) discordLinkBtn.hidden = !!identity;
    if (discordBadge) discordBadge.hidden = !identity;

    if (!identity) return;

    /* A stale "link failed" message must not stay above a linked account */
    var staleError = document.querySelector('[data-discord-msg="err"]');
    if (staleError) {
      staleError.hidden = true;
      staleError.textContent = '';
    }

    var avatarEl = document.querySelector('[data-discord-avatar]');
    if (avatarEl) {
      avatarEl.textContent = '';
      var initial = (info.name || 'D').trim().charAt(0).toUpperCase() || 'D';
      if (info.avatar) {
        var img = document.createElement('img');
        img.alt = '';
        img.src = info.avatar;
        img.addEventListener('error', function () { avatarEl.textContent = initial; });
        avatarEl.appendChild(img);
      } else {
        avatarEl.textContent = initial;
      }
    }

    var nameEl = document.querySelector('[data-discord-name]');
    if (nameEl) nameEl.textContent = info.name || 'Discord';
    var tagEl = document.querySelector('[data-discord-tag]');
    if (tagEl) tagEl.textContent = info.username ? '@' + info.username : 'Discord';
  }

  function renderActivity(activity) {
    var box = document.querySelector('[data-discord-activity]');
    if (!box) return;
    if (!activity) {
      box.hidden = true;
      return;
    }
    box.hidden = false;

    var nameEl = box.querySelector('[data-activity-name]');
    var stateEl = box.querySelector('[data-activity-state]');
    var linksEl = box.querySelector('[data-activity-links]');

    if (nameEl) nameEl.textContent = activity.name || 'Discord';
    if (stateEl) {
      var bits = [activity.details, activity.state].filter(Boolean);
      stateEl.textContent = bits.join(' · ');
      stateEl.hidden = !bits.length;
    }

    if (linksEl) {
      linksEl.textContent = '';
      (activity.links || []).forEach(function (link) {
        var a = document.createElement('a');
        a.className = 'acct-activity-link';
        a.href = link.url;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = link.label || link.url;
        linksEl.appendChild(a);
      });
      linksEl.hidden = !linksEl.children.length;
    }
  }

  /* An OAuth error comes back in the URL after the Discord round trip */
  function readUrlError() {
    function fromParams(str) {
      if (!str) return '';
      var params = new URLSearchParams(str.replace(/^[#?]/, ''));
      var code = params.get('error') || params.get('error_code');
      if (!code) return '';
      return (code + ' ' + (params.get('error_description') || '')).trim();
    }
    var hash = fromParams(window.location.hash);
    var query = fromParams(window.location.search);
    var found = hash || query;
    if (found) {
      history.replaceState(null, '', window.location.pathname);
    }
    return found;
  }

  /* ── Two-step verification (TOTP) ──────────────────── */
  function mfaApi() {
    return window.DeblockMFA || null;
  }

  function mfaMessage(kind, text) {
    document.querySelectorAll('[data-mfa-msg]').forEach(function (el) {
      el.hidden = true;
      el.textContent = '';
    });
    mfaDetail('');
    if (!text) return;
    var el = document.querySelector('[data-mfa-msg="' + kind + '"]');
    if (el) {
      el.textContent = text;
      el.hidden = false;
    }
  }

  function mfaDetail(text) {
    var el = document.querySelector('[data-mfa-detail]');
    if (!el) return;
    el.textContent = text || '';
    el.hidden = !text;
  }

  function mfaErrorText(err) {
    var msg = String((err && err.code) || '') + ' ' + String((err && err.message) || '');
    if (/invalid_totp|invalid code|invalid_grant|verification failed/i.test(msg)) return t('mfaBadCode');
    return t('mfaError');
  }

  function setMfaState(state) {
    document.querySelectorAll('[data-mfa-state]').forEach(function (el) {
      el.hidden = el.getAttribute('data-mfa-state') !== state;
    });
    if (mfaBadge) mfaBadge.hidden = state !== 'on';
  }

  function paintMfa() {
    var api = mfaApi();
    if (!api || !document.querySelector('.acct-mfa')) return;
    api.list()
      .then(function (factors) {
        activeFactor = factors.verified.length ? factors.verified[0].id : null;
        if (setupFactor) return;
        setMfaState(activeFactor ? 'on' : 'off');
        if (!activeFactor) return;
        var since = document.querySelector('[data-mfa-since]');
        if (!since) return;
        var raw = factors.verified[0].created_at || factors.verified[0].updated_at || '';
        var date = raw ? new Date(raw) : null;
        since.textContent = date && !isNaN(date.getTime())
          ? t('mfaSince') + date.toLocaleDateString(lang() === 'en' ? 'en-GB' : 'fr-FR')
          : '';
      })
      .catch(function () { /* no factor list: leave the card as it is */ });
  }

  function startMfaSetup() {
    var api = mfaApi();
    if (!api) return mfaMessage('err', t('mfaError'));
    mfaMessage('', '');
    if (mfaStartBtn) mfaStartBtn.disabled = true;
    api.list()
      .then(function (factors) {
        /* Drop the half-finished factors of an earlier try */
        return Promise.all(factors.unverified.map(function (f) {
          return api.unenroll(f.id).catch(function () { return null; });
        }));
      })
      .then(function () { return api.enroll(); })
      .then(function (res) {
        setupFactor = res.factorId;
        var qr = document.querySelector('[data-mfa-qr]');
        if (qr) {
          qr.textContent = '';
          if (res.qr) {
            var img = document.createElement('img');
            img.alt = 'QR code';
            img.src = res.qr;
            qr.appendChild(img);
          }
        }
        var secret = document.querySelector('[data-mfa-secret]');
        if (secret) secret.textContent = res.secret || '—';
        setMfaState('setup');
        var input = mfaSetupForm && mfaSetupForm.querySelector('input[name="code"]');
        if (input) input.focus();
      })
      .catch(function (err) {
        mfaMessage('err', t('mfaSetupFailed'));
        mfaDetail(err && (err.message || String(err)));
      })
      .then(function () { if (mfaStartBtn) mfaStartBtn.disabled = false; });
  }

  function readCode(form) {
    if (!form) return '';
    return String(new FormData(form).get('code') || '').replace(/\s+/g, '');
  }

  function onMfaSetupVerify(e) {
    e.preventDefault();
    if (!mfaSetupForm) return;
    clearMessages(mfaSetupForm);
    var code = readCode(mfaSetupForm);
    if (!/^\d{6}$/.test(code)) return showMessage(mfaSetupForm, 'err', t('mfaNeedCode'));
    var api = mfaApi();
    if (!api || !setupFactor) return showMessage(mfaSetupForm, 'err', t('mfaError'));

    setBusy(mfaSetupForm, true);
    api.verify(setupFactor, code)
      .then(function () {
        activeFactor = setupFactor;
        setupFactor = null;
        mfaSetupForm.reset();
        setMfaState('on');
        mfaMessage('ok', t('mfaActive'));
        paintMfa();
      })
      .catch(function (err) {
        showMessage(mfaSetupForm, 'err', mfaErrorText(err));
        mfaDetail(err && (err.message || String(err)));
      })
      .then(function () { setBusy(mfaSetupForm, false); });
  }

  function onMfaOff(e) {
    e.preventDefault();
    if (!mfaOffForm || !activeFactor) return;
    clearMessages(mfaOffForm);
    var code = readCode(mfaOffForm);
    if (!/^\d{6}$/.test(code)) return showMessage(mfaOffForm, 'err', t('mfaNeedCode'));
    var api = mfaApi();
    if (!api) return showMessage(mfaOffForm, 'err', t('mfaError'));

    setBusy(mfaOffForm, true);
    api.verify(activeFactor, code)
      .then(function () { return api.unenroll(activeFactor); })
      .then(function () {
        activeFactor = null;
        mfaOffForm.reset();
        setMfaState('off');
        mfaMessage('ok', t('mfaDisabled'));
      })
      .catch(function (err) {
        showMessage(mfaOffForm, 'err', mfaErrorText(err));
        mfaDetail(err && (err.message || String(err)));
      })
      .then(function () { setBusy(mfaOffForm, false); });
  }

  function onMfaLogin(e) {
    e.preventDefault();
    if (!mfaLoginForm || !pendingFactor) return;
    clearMessages(mfaLoginForm);
    var code = readCode(mfaLoginForm);
    if (!/^\d{6}$/.test(code)) return showMessage(mfaLoginForm, 'err', t('mfaNeedCode'));
    var api = mfaApi();
    if (!api) return showMessage(mfaLoginForm, 'err', t('mfaError'));

    setBusy(mfaLoginForm, true);
    api.verify(pendingFactor, code)
      .then(function () {
        pendingFactor = null;
        mfaLoginForm.reset();
        paint();
      })
      .catch(function (err) { showMessage(mfaLoginForm, 'err', mfaErrorText(err)); })
      .then(function () { setBusy(mfaLoginForm, false); });
  }

  /* After a sign-in: does the account still need its code? */
  function gate() {
    var api = mfaApi();
    gatePending = true;
    function done(needs) {
      gatePending = false;
      return needs;
    }
    if (!api) return Promise.resolve(done(false));
    return api.gate()
      .then(function (res) {
        pendingFactor = res.needs ? res.factorId : null;
        if (pendingFactor) showPanel('mfa');
        return done(!!pendingFactor);
      })
      .catch(function () { return done(false); });
  }

  /* ── Tabs ──────────────────────────────────────────── */
  document.querySelectorAll('[data-acct-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.getAttribute('data-acct-mode');
      if (loginForm) loginForm.hidden = mode !== 'login';
      if (signupForm) signupForm.hidden = mode !== 'signup';
      document.querySelectorAll('[data-acct-mode]').forEach(function (other) {
        var on = other === btn;
        other.classList.toggle('is-on', on);
        other.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      clearMessages(loginForm);
      clearMessages(signupForm);
      var target = (mode === 'signup' ? signupForm : loginForm);
      var first = target && target.querySelector('input');
      if (first) first.focus();
    });
  });

  /* ── Login / signup ────────────────────────────────── */
  function onLogin(e) {
    e.preventDefault();
    if (!loginForm) return;
    clearMessages(loginForm);

    var data = new FormData(loginForm);
    var email = String(data.get('email') || '').trim();
    var password = String(data.get('password') || '');
    if (!email || !password) return showMessage(loginForm, 'err', t('needFields'));

    var d = auth();
    if (!d || typeof d.login !== 'function') return showMessage(loginForm, 'err', t('unavailable'));

    setBusy(loginForm, true);
    Promise.resolve(d.ready ? d.ready() : null)
      .then(function () { return d.login(email, password); })
      .then(function () {
        loginForm.reset();
        return gate();
      })
      .then(function (needsCode) { if (!needsCode) paint(); })
      .catch(function (err) { showMessage(loginForm, 'err', errorText(err)); })
      .then(function () { setBusy(loginForm, false); });
  }

  function onSignup(e) {
    e.preventDefault();
    if (!signupForm) return;
    clearMessages(signupForm);

    var data = new FormData(signupForm);
    var email = String(data.get('email') || '').trim();
    var password = String(data.get('password') || '');
    var pseudo = String(data.get('pseudo') || '').trim();
    if (!email || !password) return showMessage(signupForm, 'err', t('needFields'));
    if (password.length < 6) return showMessage(signupForm, 'err', t('shortPass'));

    var d = auth();
    if (!d || typeof d.signUp !== 'function') return showMessage(signupForm, 'err', t('unavailable'));

    setBusy(signupForm, true);
    Promise.resolve(d.ready ? d.ready() : null)
      .then(function () {
        return d.signUp(email, password, pseudo || email.split('@')[0], window.location.origin + '/account');
      })
      .then(function (res) {
        if (res && res.session) {
          signupForm.reset();
          paint();
        } else {
          showMessage(signupForm, 'ok', t('created'));
        }
      })
      .catch(function (err) { showMessage(signupForm, 'err', errorText(err)); })
      .then(function () { setBusy(signupForm, false); });
  }

  /* ── Profile ───────────────────────────────────────── */
  function onProfile(e) {
    e.preventDefault();
    if (!profileForm) return;
    clearMessages(profileForm);

    var data = new FormData(profileForm);
    var pseudo = String(data.get('pseudo') || '').trim();
    var avatar = String(data.get('avatar') || '').trim();
    if (!pseudo) return showMessage(profileForm, 'err', t('needName'));

    var d = auth();
    if (!d || typeof d.updateProfile !== 'function') return showMessage(profileForm, 'err', t('unavailable'));

    setBusy(profileForm, true);
    d.updateProfile({ display_name: pseudo, avatar_url: avatar })
      .then(function () {
        showMessage(profileForm, 'ok', t('profileSaved'));
        paint();
      })
      .catch(function (err) { showMessage(profileForm, 'err', errorText(err)); })
      .then(function () { setBusy(profileForm, false); });
  }

  /* ── Email ─────────────────────────────────────────── */
  function onEmail(e) {
    e.preventDefault();
    if (!emailForm) return;
    clearMessages(emailForm);

    var data = new FormData(emailForm);
    var email = String(data.get('email') || '').trim();
    if (!email || email.indexOf('@') < 1) return showMessage(emailForm, 'err', t('needEmail'));

    var d = auth();
    if (!d || typeof d.updateEmail !== 'function') return showMessage(emailForm, 'err', t('unavailable'));

    setBusy(emailForm, true);
    d.updateEmail(email)
      .then(function () { showMessage(emailForm, 'ok', t('emailSaved')); })
      .catch(function (err) { showMessage(emailForm, 'err', errorText(err)); })
      .then(function () { setBusy(emailForm, false); });
  }

  /* ── Password ──────────────────────────────────────── */
  function onPassword(e) {
    e.preventDefault();
    if (!passForm) return;
    clearMessages(passForm);

    var data = new FormData(passForm);
    var password = String(data.get('password') || '');
    if (password.length < 6) return showMessage(passForm, 'err', t('shortPass'));

    var d = auth();
    if (!d || typeof d.updatePassword !== 'function') return showMessage(passForm, 'err', t('unavailable'));

    setBusy(passForm, true);
    d.updatePassword(password)
      .then(function () {
        passForm.reset();
        showMessage(passForm, 'ok', t('passwordSaved'));
      })
      .catch(function (err) { showMessage(passForm, 'err', errorText(err)); })
      .then(function () { setBusy(passForm, false); });
  }

  /* ── Logout ────────────────────────────────────────── */
  document.querySelectorAll('[data-page-logout]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var d = auth();
      btn.disabled = true;
      Promise.resolve(d && d.logout ? d.logout() : null)
        .then(function () { paint(); })
        .catch(function () { paint(); })
        .then(function () { btn.disabled = false; });
    });
  });

  /* Fields the user typed in must not be overwritten by a repaint */
  document.querySelectorAll('.acct-form input').forEach(function (input) {
    input.addEventListener('input', function () { input.dataset.touched = '1'; });
  });

  /* ── Profile picture ──────────────────────────────── */
  function clearPhotoMessages() {
    document.querySelectorAll('[data-photo-msg]').forEach(function (el) {
      el.hidden = true;
      el.textContent = '';
    });
  }

  function photoMessage(kind, text) {
    var el = document.querySelector('[data-photo-msg="' + kind + '"]');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
  }

  /* Shrink the picture before the upload: 512px JPEG, a few dozen KB */
  function shrinkImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth;
        var h = img.naturalHeight;
        if (!w || !h) {
          URL.revokeObjectURL(url);
          reject(new Error('empty image'));
          return;
        }
        var scale = Math.min(1, 512 / Math.max(w, h));
        var canvas = document.createElement('canvas');
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else reject(new Error('encode failed'));
        }, 'image/jpeg', 0.86);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('decode failed'));
      };
      img.src = url;
    });
  }

  function uploadAvatar(file) {
    var d = auth();
    var user = currentUser();
    if (!d || !user) return;
    if (!/^image\//.test(file.type)) {
      clearPhotoMessages();
      return photoMessage('err', t('photoType'));
    }
    if (file.size > 12 * 1024 * 1024) {
      clearPhotoMessages();
      return photoMessage('err', t('photoTooBig'));
    }

    var token = d.getAccessToken ? d.getAccessToken() : null;
    var supabaseUrl = d.getSupabaseUrl();
    var anonKey = d.getAnonKey();
    var path = user.id + '/' + Date.now() + '.jpg';

    clearPhotoMessages();
    photoMessage('ok', t('photoSending'));
    document.body.classList.add('acct-photo-busy');
    if (pickBtn) pickBtn.disabled = true;

    shrinkImage(file)
      .then(function (blob) {
        return fetch(supabaseUrl + '/storage/v1/object/avatars/' + path, {
          method: 'POST',
          headers: {
            apikey: anonKey,
            Authorization: 'Bearer ' + (token || anonKey),
            'Content-Type': 'image/jpeg',
            'x-upsert': 'true',
          },
          body: blob,
        }).then(function (res) {
          if (res.ok) return supabaseUrl + '/storage/v1/object/public/avatars/' + path;
          return res.text().then(function (txt) {
            var err = new Error('upload ' + res.status + ' ' + txt.slice(0, 120));
            err.code = 'upload';
            throw err;
          });
        });
      })
      .then(function (publicUrl) {
        return d.updateProfile({ avatar_url: publicUrl });
      })
      .then(function () {
        paint();
        clearPhotoMessages();
        photoMessage('ok', t('photoSaved'));
      })
      .catch(function (err) {
        clearPhotoMessages();
        photoMessage('err', err && err.code === 'upload' ? t('photoFailed') : t('generic'));
      })
      .then(function () {
        document.body.classList.remove('acct-photo-busy');
        if (pickBtn) pickBtn.disabled = false;
      });
  }

  if (pickBtn && avatarInput) {
    pickBtn.addEventListener('click', function () { avatarInput.click(); });
    avatarInput.addEventListener('change', function () {
      var file = avatarInput.files && avatarInput.files[0];
      avatarInput.value = '';
      if (file) uploadAvatar(file);
    });
  }

  /* ── Boot ──────────────────────────────────────────── */
  function boot() {
    if (loginForm) loginForm.addEventListener('submit', onLogin);
    if (signupForm) signupForm.addEventListener('submit', onSignup);
    if (profileForm) profileForm.addEventListener('submit', onProfile);
    if (emailForm) emailForm.addEventListener('submit', onEmail);
    if (passForm) passForm.addEventListener('submit', onPassword);
    if (mfaSetupForm) mfaSetupForm.addEventListener('submit', onMfaSetupVerify);
    if (mfaOffForm) mfaOffForm.addEventListener('submit', onMfaOff);
    if (mfaLoginForm) mfaLoginForm.addEventListener('submit', onMfaLogin);
    if (mfaStartBtn) mfaStartBtn.addEventListener('click', startMfaSetup);
    if (mfaCancelBtn) {
      mfaCancelBtn.addEventListener('click', function () {
        var api = mfaApi();
        var id = setupFactor;
        setupFactor = null;
        mfaMessage('', '');
        setMfaState('off');
        if (api && id) api.unenroll(id).catch(function () {});
      });
    }

    var api = discord();

    if (discordLinkBtn) {
      discordLinkBtn.addEventListener('click', function () {
        if (!api) return;
        discordMessage('', '');
        discordLinkBtn.disabled = true;
        api.link()
          .catch(function (err) {
            discordMessage('err', discordErrorText(err));
            discordDetail(err && (err.message || String(err)));
          })
          .then(function () { discordLinkBtn.disabled = false; });
      });
    }

    if (discordUnlinkBtn) {
      discordUnlinkBtn.addEventListener('click', function () {
        if (!api) return;
        var identity = api.getIdentity(currentUser());
        if (!identity) return;
        if (!window.confirm(t('discordUnlinkConfirm'))) return;

        discordMessage('', '');
        discordUnlinkBtn.disabled = true;
        api.unlink(identity)
          .then(function () {
            discordMessage('ok', t('discordUnlinked'));
            paint();
            setTimeout(paint, 900);
          })
          .catch(function (err) {
            discordMessage('err', t('discordUnlinkFailed'));
            discordDetail(err && (err.message || String(err)));
          })
          .then(function () { discordUnlinkBtn.disabled = false; });
      });
    }

    if (api) {
      api.onActivityChange(renderActivity);
      if (api.hasActivitySource()) api.getActivity();
    }

    var urlError = readUrlError();
    if (urlError) {
      discordMessage('err', /denied|cancel/i.test(urlError) ? t('discordCanceled') : discordErrorText(new Error(urlError)));
      discordDetail(urlError);
    }

    var d = auth();
    if (d && typeof d.ready === 'function') {
      showPanel('loading');
      d.ready().then(function () {
        gate().then(function () { paint(); });
        if (typeof d.onAuthStateChanged === 'function') {
          d.onAuthStateChanged(function () { paint(); });
        }
      }, function () { paint(); });
    } else {
      paint();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* Re-paint the dynamic names after a language switch */
  var previousLangChange = window.onLangChange;
  window.onLangChange = function () {
    if (typeof previousLangChange === 'function') previousLangChange();
    paint();
  };
})();
