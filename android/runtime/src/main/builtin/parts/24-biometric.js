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

  function abortedError() {
    return toError({ name: 'AbortError', code: 'canceled', message: 'Aborted' });
  }

  function resolveSignal(options, signal) {
    if (options === null || typeof options !== 'object') {
      throw new TypeError('authenticate: options must be an object');
    }
    const Signal = globalThis.AbortSignal;
    const sig = signal !== undefined ? signal : options.signal;
    if (sig !== undefined && sig !== null && (typeof Signal !== 'function' || !(sig instanceof Signal))) {
      throw new TypeError('authenticate: signal must be an AbortSignal');
    }
    return sig ?? null;
  }

  function serializeAuthRequest(options) {
    const act = options.activity !== undefined ? options.activity : null;
    const payload = {};
    for (const k of Object.keys(options)) {
      if (k !== 'activity' && k !== 'signal') payload[k] = options[k];
    }
    return { activity: act, optionsJson: JSON.stringify(payload) };
  }

  define(BiometricManager.prototype, 'authenticate', function authenticate(options, signal) {
    let sig;
    let serialized;
    try {
      sig = resolveSignal(options, signal);
      // Materialize all user-provided getters/toJSON before inspecting AbortSignal state.
      serialized = serializeAuthRequest(options);
    } catch (err) {
      return Promise.reject(err);
    }
    if (sig && sig.aborted) {
      return Promise.reject(abortedError());
    }

    return new Promise((resolve, reject) => {
      let settled = false;
      let abortRequested = false;
      let token = 0;

      const finishAbort = () => {
        if (settled) return;
        settled = true;
        if (sig) removeEventListenerOn(sig, 'abort', onAbort);
        reject(abortedError());
      };

      const onAbort = () => {
        abortRequested = true;
        if (token > 0) {
          try { this.cancelAuthentication(token); } catch (_) {}
        }
        finishAbort();
      };

      if (sig) addEventListenerOn(sig, 'abort', onAbort, { once: true });

      try {
        token = startAuthenticationRaw.call(this, serialized.activity, serialized.optionsJson, (result) => {
          if (settled) return;
          if (abortRequested || (sig && sig.aborted)) {
            finishAbort();
            return;
          }
          settled = true;
          if (sig) removeEventListenerOn(sig, 'abort', onAbort);
          if (result && result['@error']) {
            reject(toError(result['@error']));
          } else {
            resolve(result);
          }
        });
        if (abortRequested || (sig && sig.aborted)) {
          if (token > 0) {
            try { this.cancelAuthentication(token); } catch (_) {}
          }
          finishAbort();
        }
      } catch (err) {
        if (!settled) {
          settled = true;
          if (sig) removeEventListenerOn(sig, 'abort', onAbort);
          reject((abortRequested || (sig && sig.aborted)) ? abortedError() : err);
        }
      }
    });
  });
})
