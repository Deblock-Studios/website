/* ═══════════════════════════════════════════════════════════
   DEBLOCK STUDIOS — discord.js
   Lien du compte Discord + activité du bot.

   Lien du compte : Supabase linkIdentity(). Il faut activer le
   fournisseur Discord dans Supabase (Authentication → Providers).

   Activité du bot : mets l'URL de présence du bot dans
   CONFIG.activityEndpoint. Le module accepte l'une de ces formes :

     { "activity": { ... } }   |   { "activity": null }   |   { ... }

   Champs lus : name, details, state, url, image / image_url,
   startedAt / start, et les liens : links[] ou buttons[]
   (label + url). Les liens doivent commencer par http(s).
   Exemple :
     { "activity": {
         "name": "MultiCraft Info",
         "details": "Nouveaux serveurs",
         "state": "3 412 joueurs",
         "buttons": [{ "label": "Voir le site", "url": "https://…" }]
     } }
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var CONFIG = {
    provider: 'discord',
    /* URL de présence du bot (vide = activité désactivée) */
    activityEndpoint: '',
    activityTtl: 60000,
  };

  function client() {
    return window.Deblock && typeof Deblock.getClient === 'function' ? Deblock.getClient() : null;
  }

  function redirectTo() {
    return window.location.origin + '/account';
  }

  /* The auth module caches its user and only refreshes it on a session
     event. After unlink we keep the fresh user here so the page updates. */
  var cachedUser = null;

  function refreshUser() {
    var c = client();
    if (!c || !c.auth || typeof c.auth.getUser !== 'function') return Promise.resolve(cachedUser);
    return c.auth
      .getUser()
      .then(function (res) {
        if (!res.error && res.data && res.data.user) cachedUser = res.data.user;
        return cachedUser;
      })
      .catch(function () { return cachedUser; });
  }

  /* ── Identité liée ────────────────────────────────── */
  function getIdentity(user) {
    var target = cachedUser || user || (window.Deblock && Deblock.getUser ? Deblock.getUser() : null);
    var list = (target && target.identities) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].provider === CONFIG.provider) return list[i];
    }
    return null;
  }

  function getProfile(identity) {
    var data = (identity && identity.identity_data) || {};
    return {
      id: data.provider_id || data.sub || '',
      name: data.full_name || data.global_name || data.name || data.preferred_username || data.username || '',
      username: data.preferred_username || data.username || '',
      avatar: data.avatar_url || '',
    };
  }

  function isLinked(user) {
    return getIdentity(user) !== null;
  }

  function link() {
    var c = client();
    if (!c) return Promise.reject(new Error('auth-unavailable'));
    if (!c.auth || typeof c.auth.linkIdentity !== 'function') {
      return Promise.reject(new Error('link-unsupported'));
    }
    return c.auth
      .linkIdentity({ provider: CONFIG.provider, options: { redirectTo: redirectTo() } })
      .then(function (res) {
        if (res.error) throw res.error;
        return res.data;
      });
  }

  function unlink(identity) {
    var c = client();
    var target = identity || getIdentity();
    if (!c || !target) return Promise.reject(new Error('nothing-to-unlink'));
    if (typeof c.auth.unlinkIdentity !== 'function') {
      return Promise.reject(new Error('link-unsupported'));
    }
    return c.auth.unlinkIdentity(target).then(function (res) {
      if (res.error) throw res.error;
      /* unlinkIdentity returns the updated user; keep it right away */
      if (res.data && res.data.user) cachedUser = res.data.user;
      return refreshUser().then(function () { return true; });
    });
  }

  /* ── Activité du bot ──────────────────────────────── */
  var cache = { at: 0, data: null, fetched: false };
  var listeners = [];
  var inflight = null;

  function text(value) {
    return typeof value === 'string' && value.trim() ? value.trim() : '';
  }

  function isUrl(value) {
    return /^https?:\/\//i.test(value);
  }

  function cleanLinks(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (entry) {
      if (!entry) return;
      var url = text(entry.url || entry.href);
      if (!isUrl(url)) return;
      var label = text(entry.label || entry.name) || url.replace(/^https?:\/\//, '').slice(0, 42);
      for (var i = 0; i < out.length; i++) if (out[i].url === url) return;
      out.push({ label: label, url: url });
    });
    return out.slice(0, 4);
  }

  function normalize(payload) {
    if (!payload) return null;
    var a = payload.activity || payload.data || payload;
    if (!a || typeof a !== 'object' || Array.isArray(a)) return null;

    var links = cleanLinks(a.links || a.buttons);
    var main = text(a.url);
    if (main && isUrl(main) && !links.some(function (l) { return l.url === main; })) {
      links.unshift({ label: text(a.name) || main, url: main });
    }

    var act = {
      name: text(a.name),
      details: text(a.details),
      state: text(a.state),
      image: text(a.image || a.image_url || a.large_image),
      url: isUrl(main) ? main : '',
      startedAt: a.startedAt || a.start || (a.timestamps && a.timestamps.start) || null,
      links: links,
    };

    if (!act.name && !act.details && !act.state && !act.links.length) return null;
    return act;
  }

  function emit(activity) {
    listeners.forEach(function (cb) {
      try { cb(activity); } catch (e) { console.error('[Discord] listener error:', e); }
    });
  }

  function getActivity(force) {
    if (!CONFIG.activityEndpoint) return Promise.resolve(null);

    var fresh = cache.fetched && Date.now() - cache.at < CONFIG.activityTtl;
    if (!force && fresh) return Promise.resolve(cache.data);
    if (inflight) return inflight;

    inflight = fetch(CONFIG.activityEndpoint, {
      headers: { Accept: 'application/json' },
      credentials: 'omit',
      cache: 'no-store',
    })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (json) {
        cache = { at: Date.now(), data: normalize(json), fetched: true };
        emit(cache.data);
        return cache.data;
      })
      .catch(function () {
        cache = { at: Date.now(), data: null, fetched: true };
        emit(null);
        return null;
      })
      .then(function (value) {
        inflight = null;
        return value;
      });

    return inflight;
  }

  function onActivityChange(callback) {
    listeners.push(callback);
    if (cache.fetched) setTimeout(function () { callback(cache.data); }, 0);
    return function () {
      listeners = listeners.filter(function (cb) { return cb !== callback; });
    };
  }

  /* ── API ──────────────────────────────────────────── */
  window.DeblockDiscord = {
    config: CONFIG,
    isAvailable: function () { return !!client(); },
    isLinked: isLinked,
    getUser: function () { return cachedUser; },
    refreshUser: refreshUser,
    getIdentity: getIdentity,
    getProfile: getProfile,
    link: link,
    unlink: unlink,
    hasActivitySource: function () { return !!CONFIG.activityEndpoint; },
    setActivityEndpoint: function (url) {
      CONFIG.activityEndpoint = text(url);
      cache = { at: 0, data: null, fetched: false };
    },
    normalize: normalize,
    getActivity: getActivity,
    refreshActivity: function () { return getActivity(true); },
    onActivityChange: onActivityChange,
  };
})();
