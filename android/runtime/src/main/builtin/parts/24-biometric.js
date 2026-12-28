// BiometricManager Promise wrapper, AbortSignal cancellation, and BiometricAuthHelpEvent.
(function (ctx) {
  'use strict';

  const { DOMException, Event, addEventListenerOn, define, defineEventClass, removeEventListenerOn } = ctx;

  defineEventClass('BiometricAuthHelpEvent', Event, {
    helpCode: ['string', ''],
    helpString: ['string', ''],
  });

  const BiometricManager = globalThis.BiometricManager;
  if (typeof BiometricManager !== 'function') return;

  const startAuthenticationRaw = BiometricManager.prototype._startAuthentication;
  delete BiometricManager.prototype._startAuthentication;

  function toError(raw) {
    const err = new DOMException(raw.message || raw.code || 'Biometric error', raw.name || 'UnknownError');
    Object.defineProperty(err, 'code', { value: raw.code || 'unknown', enumerable: true, configurable: true });
    return err;
  }

  define(BiometricManager.prototype, 'authenticate', function authenticate(options, signal) {
    const Signal = globalThis.AbortSignal;
    if (options === null || typeof options !== 'object') {
      return Promise.reject(new TypeError('authenticate: options must be an object'));
    }
    const sig = signal !== undefined ? signal : options.signal;
    if (sig !== undefined && sig !== null && (typeof Signal !== 'function' || !(sig instanceof Signal))) {
      return Promise.reject(new TypeError('authenticate: signal must be an AbortSignal'));
    }
    if (sig && sig.aborted) {
      return Promise.reject(toError({ name: 'AbortError', code: 'canceled', message: 'Aborted' }));
    }

    const act = options.activity !== undefined ? options.activity : null;
    const payload = {};
    for (const k of Object.keys(options)) {
      if (k !== 'activity' && k !== 'signal') payload[k] = options[k];
    }

    return new Promise((resolve, reject) => {
      let settled = false;
      let token = 0;
      const onAbort = () => {
        if (settled) return;
        if (token > 0) {
          try { this.cancelAuthentication(token); } catch (_) {}
        }
      };
      if (sig) addEventListenerOn(sig, 'abort', onAbort, { once: true });

      try {
        token = startAuthenticationRaw.call(this, act, JSON.stringify(payload), (result) => {
          if (settled) return;
          settled = true;
          if (sig) removeEventListenerOn(sig, 'abort', onAbort);
          if (result && result['@error']) {
            reject(toError(result['@error']));
          } else {
            resolve(result);
          }
        });
      } catch (err) {
        settled = true;
        if (sig) removeEventListenerOn(sig, 'abort', onAbort);
        reject(err);
      }
    });
  });
})
