// The JS half of tracking authorization and the advertising identifier: ATTrackingManager,
// ASIdentifierManager. Native classes are registered in NacreAppTrackingTransparency.mm.
(function (ctx) {
  'use strict';

  const {
    define,
    registerBlock,
    releaseBlock,
  } = ctx;

  const AT = globalThis.ATTrackingManager;
  const nativeRequest = AT.__requestTrackingAuthorization;
  delete AT.__requestTrackingAuthorization;

  define(AT, 'requestTrackingAuthorization', function requestTrackingAuthorization() {
    let settle;
    let fail;
    const answered = new Promise((resolve, reject) => { settle = resolve; fail = reject; });
    const completion = registerBlock((status, raw) => {
      if (typeof status === 'string') {
        settle(status);
      } else {
        fail(new TypeError('requestTrackingAuthorization: the system answered with a ' +
                           'status this runtime does not know (' + raw + ')'));
      }
    }, true);
    try {
      nativeRequest.call(AT, completion);
    } catch (err) {
      releaseBlock(completion);
      fail(err);
    }
    return answered;
  });

  const AS = globalThis.ASIdentifierManager;
  const nativeShared = AS.__sharedManager;
  delete AS.__sharedManager;
  let sharedManager = null;

  define(AS, 'sharedManager', function sharedManagerFn() {
    if (sharedManager === null) {
      sharedManager = nativeShared.call(AS);
    }
    return sharedManager;
  });
})
