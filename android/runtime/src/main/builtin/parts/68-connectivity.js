// Network connectivity: application.connectivityManager (Android's ConnectivityManager and
// NetworkCapabilities). The native side is ConnectivityDomain.kt.
(function (ctx) {
  'use strict';

  const {
    Application,
    Event,
    EventTarget,
    addEventListenerOn,
    application,
    defineEventClass,
    defineNativeClass,
    dispatchEventOn,
    enumArgument,
    kSubscribe,
    nativeCall,
    nativeCallObject,
    nativeGet,
    removeEventListenerOn,
    subscribeNative,
  } = ctx;

  function requireArgs(args, count, what) {
    if (args.length < count) {
      throw new TypeError("Failed to execute '" + what + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + args.length + ' present.');
    }
  }

  class NetworkCapabilities {
    constructor() {
      throw new TypeError('Illegal constructor: NetworkCapabilities is given by the system');
    }

    hasTransport(transport) {
      requireArgs(arguments, 1, 'hasTransport');
      return nativeCall(this, 'hasTransport', [enumArgument('networkTransport', transport, 'hasTransport')]);
    }

    hasCapability(capability) {
      requireArgs(arguments, 1, 'hasCapability');
      return nativeCall(this, 'hasCapability', [enumArgument('networkCapability', capability, 'hasCapability')]);
    }

    get linkDownstreamBandwidthKbps() { return nativeGet(this, 'linkDownstreamBandwidthKbps'); }
    get linkUpstreamBandwidthKbps() { return nativeGet(this, 'linkUpstreamBandwidthKbps'); }
    get signalStrength() { return nativeGet(this, 'signalStrength'); }
  }
  defineNativeClass('NetworkCapabilities', NetworkCapabilities);

  const NetworkCallbackEvent = defineEventClass('NetworkCallbackEvent', Event, {
    networkHandle: ['number', 0],
  }, {
    check(o, ctorName) {
      if (o.networkHandle === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.networkHandle is required");
      }
    },
  });

  const NetworkCapabilitiesEvent = defineEventClass('NetworkCapabilitiesEvent', Event, {
    networkHandle: ['number', 0],
    networkCapabilities: ['NetworkCapabilities?', null],
  }, {
    check(o, ctorName) {
      if (o.networkHandle === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.networkHandle is required");
      }
      if (!(o.networkCapabilities instanceof NetworkCapabilities)) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.networkCapabilities must be a NetworkCapabilities");
      }
    },
  });

  const NetworkBlockedStatusEvent = defineEventClass('NetworkBlockedStatusEvent', Event, {
    networkHandle: ['number', 0],
    blocked: ['boolean', false],
  }, {
    check(o, ctorName) {
      if (o.networkHandle === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.networkHandle is required");
      }
    },
  });

  const callbackEvents = new Set(['available', 'lost', 'capabilitieschange', 'blockedstatuschange']);

  function relayCapabilitiesChange(e) {
    const caps = e.detail;
    if (!(caps instanceof NetworkCapabilities)) return;
    const networkHandle = nativeGet(caps, '@networkHandle');
    dispatchEventOn(this, new NetworkCapabilitiesEvent('capabilitieschange', {
      networkHandle,
      networkCapabilities: caps,
    }));
  }

  class ConnectivityManager extends EventTarget {
    constructor() {
      throw new TypeError('Illegal constructor: use application.connectivityManager');
    }

    get activeNetworkCapabilities() {
      return nativeCallObject(this, '@activeNetworkCapabilities', []);
    }

    [kSubscribe](type, on) {
      if (!callbackEvents.has(type)) return;
      if (type === 'capabilitieschange') {
        if (on) addEventListenerOn(this, '@capabilitieschange', relayCapabilitiesChange);
        else removeEventListenerOn(this, '@capabilitieschange', relayCapabilitiesChange);
      }
      subscribeNative(this, type, on);
    }
  }
  defineNativeClass('ConnectivityManager', ConnectivityManager);

  let manager = null;
  Object.defineProperty(Application.prototype, 'connectivityManager', {
    get() {
      if (manager === null) manager = nativeCallObject(application, 'connectivityManager', []);
      return manager;
    },
    enumerable: true,
    configurable: true,
  });
})