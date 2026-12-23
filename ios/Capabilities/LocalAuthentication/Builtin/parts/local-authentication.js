// The JS half of LAContext: Face ID / Touch ID authentication.
// Native class is registered in NacreLocalAuthentication.mm.
(function (ctx) {
  'use strict';

  const {
    extendNativePrototype,
    has,
    nativeCallAsync,
    toText,
  } = ctx;

  const LA = globalThis.LAContext;
  const nativeCanEvalError = LA.prototype.__canEvaluatePolicyErrorRaw;
  const nativeCheckPolicy = LA.prototype.__checkPolicy;
  delete LA.prototype.__canEvaluatePolicyErrorRaw;
  delete LA.prototype.__checkPolicy;

  extendNativePrototype(LA, class {
    canEvaluatePolicyError(policy) {
      const fields = nativeCanEvalError.call(this, policy);
      if (fields == null) return null;
      return ctx.makeError(fields.name, fields.message, fields);
    }

    evaluatePolicy(policy, options) {
      nativeCheckPolicy.call(this, policy);
      const o = options == null ? {} : options;
      if (!has(o, 'localizedReason')) {
        throw new TypeError('evaluatePolicy needs options.localizedReason');
      }
      const reason = toText(o.localizedReason);
      if (reason === '') {
        throw new TypeError('evaluatePolicy: localizedReason must not be empty');
      }
      return nativeCallAsync(this, 'evaluatePolicy:localizedReason:', [policy, reason]);
    }
  });
})
