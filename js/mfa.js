/* ── Deblock MFA module (Supabase TOTP) ──
 *
 * Two-step verification with an authenticator app
 * (Google Authenticator, Microsoft Authenticator, Authy, 1Password…).
 *
 * Usage:
 *   DeblockMFA.available()            → boolean
 *   DeblockMFA.list()                 → { all, verified, unverified }
 *   DeblockMFA.enroll()               → { factorId, qr, secret, uri }
 *   DeblockMFA.verify(factorId, code) → session (raises the session to aal2)
 *   DeblockMFA.unenroll(factorId)     → true (needs an aal2 session)
 *   DeblockMFA.level()                → { current: 'aal1'|'aal2', next }
 *   DeblockMFA.gate()                 → { needs, factorId }  (after sign-in)
 */
(function () {
  'use strict';

  function client() {
    var d = window.Deblock;
    return d && typeof d.getClient === 'function' ? d.getClient() : null;
  }

  function mfa() {
    var c = client();
    return c && c.auth ? c.auth.mfa : null;
  }

  function ready() {
    var d = window.Deblock;
    return d && typeof d.ready === 'function' ? d.ready() : Promise.resolve();
  }

  function available() {
    var m = mfa();
    return !!(m && typeof m.enroll === 'function');
  }

  function needMfa() {
    return new Promise(function (resolve, reject) {
      if (!mfa()) {
        var err = new Error('mfa-unavailable');
        err.code = 'mfa-unavailable';
        reject(err);
        return;
      }
      resolve(mfa());
    });
  }

  function list() {
    return ready().then(needMfa).then(function (m) {
      return m.listFactors().then(function (res) {
        if (res.error) throw res.error;
        var all = (res.data && res.data.all) || [];
        return {
          all: all,
          verified: all.filter(function (f) { return f.status === 'verified'; }),
          unverified: all.filter(function (f) { return f.status !== 'verified'; }),
        };
      });
    });
  }

  function enroll() {
    return ready().then(needMfa).then(function (m) {
      return m.enroll({ factorType: 'totp', friendlyName: 'Deblock' }).then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        var totp = data.totp || {};
        return {
          factorId: data.id,
          qr: totp.qr_code || '',
          secret: totp.secret || '',
          uri: totp.uri || '',
        };
      });
    });
  }

  function verify(factorId, code) {
    return ready().then(needMfa).then(function (m) {
      return m.challenge({ factorId: factorId }).then(function (res) {
        if (res.error) throw res.error;
        return m.verify({
          factorId: factorId,
          challengeId: res.data.id,
          code: String(code || '').trim(),
        });
      }).then(function (res) {
        if (res.error) throw res.error;
        return res.data;
      });
    });
  }

  function unenroll(factorId) {
    return ready().then(needMfa).then(function (m) {
      return m.unenroll({ factorId: factorId }).then(function (res) {
        if (res.error) throw res.error;
        return true;
      });
    });
  }

  function level() {
    return ready().then(needMfa).then(function (m) {
      return m.getAuthenticatorAssuranceLevel().then(function (res) {
        if (res.error) throw res.error;
        return {
          current: (res.data && res.data.currentLevel) || null,
          next: (res.data && res.data.nextLevel) || null,
        };
      });
    });
  }

  /* After a sign-in: does this account still need a code? */
  function gate() {
    return level().then(function (lv) {
      if (lv.current === 'aal1' && lv.next === 'aal2') {
        return list().then(function (factors) {
          return {
            needs: true,
            factorId: factors.verified.length ? factors.verified[0].id : null,
          };
        });
      }
      return { needs: false, factorId: null };
    }).catch(function () {
      return { needs: false, factorId: null };
    });
  }

  window.DeblockMFA = {
    available: available,
    list: list,
    enroll: enroll,
    verify: verify,
    unenroll: unenroll,
    level: level,
    gate: gate,
  };
})();
