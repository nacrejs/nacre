// The JS half of location: CLLocationManager, CLLocation, CLLocationCoordinate2D.
//
// This is **the capability package's own part**: it isn't in the core but ships with
// NacreCoreLocation.framework (Builtin/parts/). It is written like the core parts, with the whole
// file one function expression, and the runtime calls it once with the same ctx after all of the
// core parts have run.
(function (ctx) {
  'use strict';

  const {
    define,
    disown,
    eventFieldConverters,
    extendNativePrototype,
    native,
    nativeCallAsync,
    ownOne,
    toNumber,
    toNumberOrName,
  } = ctx;

  // ---------- Two read-only values ----------
  //
  // Following the rule for existing structs: a JS class, fields read-only, writing throws, no
  // fields can be added.
  function readOnlyField(target, name, read) {
    Object.defineProperty(target, name, {
      enumerable: true,
      get: read,
      set() {
        throw new TypeError(
          name + ' is read-only: locations are values, they cannot be changed');
      },
    });
  }

  // Latitude and longitude, in degrees. In ObjC it is the struct { latitude, longitude }.
  // The range isn't checked: the system struct doesn't check it either, and "an invalid coordinate"
  // is itself a valid value
  const CLLocationCoordinate2D = define(globalThis, 'CLLocationCoordinate2D',
    class CLLocationCoordinate2D {
      constructor(latitude, longitude) {
        const lat = toNumber(latitude, 'CLLocationCoordinate2D latitude');
        const lon = toNumber(longitude, 'CLLocationCoordinate2D longitude');
        readOnlyField(this, 'latitude', () => lat);
        readOnlyField(this, 'longitude', () => lon);
        Object.preventExtensions(this);
      }
      toString() {
        return 'CLLocationCoordinate2D(' + this.latitude + ', ' + this.longitude + ')';
      }
    });

  // A location. Only the system provides it: from manager.location, requestLocation() and the
  // locationupdate event; it can't be new'd.
  //
  // It isn't a wrapper of a native object: CLLocation is immutable, and what crosses the bridge is a
  // copy of its fields (see LocationToJSON in NacreCoreLocation.mm), built here into a read-only
  // value.
  // Accuracy, speed and course use negative numbers for "invalid" on the system side, already turned
  // into null when crossing the bridge; when the vertical accuracy is invalid, both altitudes are
  // null too
  const kFromSystem = Symbol('CLLocation');
  const LOCATION_NUMBERS = [
    'altitude', 'ellipsoidalAltitude', 'horizontalAccuracy', 'verticalAccuracy',
    'speed', 'speedAccuracy', 'course', 'courseAccuracy',
  ];
  const CLLocation = define(globalThis, 'CLLocation', class CLLocation {
    constructor(token, fields) {
      if (token !== kFromSystem) {
        throw new TypeError(
          'Illegal constructor: a CLLocation comes from CLLocationManager ' +
          '(location, requestLocation(), or the locationupdate event)');
      }
      const coordinate = new CLLocationCoordinate2D(fields.latitude, fields.longitude);
      readOnlyField(this, 'coordinate', () => coordinate);
      for (const name of LOCATION_NUMBERS) {
        const value = fields[name];
        readOnlyField(this, name, () => value);
      }
      // A new Date on every read: Date is mutable, and with a shared one, changing it would change the
      // location
      const time = fields.timestamp;
      readOnlyField(this, 'timestamp', () => new Date(time));
      const source = fields.sourceInformation == null ? null : Object.freeze({
        isSimulatedBySoftware: fields.sourceInformation.isSimulatedBySoftware === true,
        isProducedByAccessory: fields.sourceInformation.isProducedByAccessory === true,
      });
      readOnlyField(this, 'sourceInformation', () => source);
      Object.preventExtensions(this);
    }
    toString() {
      return 'CLLocation(' + this.coordinate.latitude + ', ' + this.coordinate.longitude + ')';
    }
  });
  const toLocation = (fields) => (fields == null ? null : new CLLocation(kFromSystem, fields));

  // Location errors. Built by the same factory as Promise rejections: names that exist on the Web
  // are DOMException, with the system's raw value on cause; iOS-specific ones are NSError
  function toError(fields) {
    return ctx.makeError(fields.name, fields.message, fields);
  }

  // Event classes. Fields cross the bridge as plain objects and are turned into the types above here
  ctx.defineEventClass('CLLocationUpdateEvent', ctx.Event, { locations: ['array', () => []] });
  ctx.defineEventClass('CLLocationErrorEvent', ctx.Event, { error: ['any', null] });
  eventFieldConverters.set('CLLocationUpdateEvent', (fields) => ({
    locations: fields.locations.map(toLocation),
  }));
  eventFieldConverters.set('CLLocationErrorEvent', (fields) => ({ error: toError(fields) }));

  // ---------- CLLocationManager ----------
  //
  // Only "while using the app" location. Always-on location, background location, geofencing and
  // the compass aren't done, and those names don't exist on the class.
  //
  // Who holds the manager:
  //   - Nobody holds it for you on the native side: the system doesn't hold a CLLocationManager,
  //     and once it is released, updates stop and pending requests never get an answer.
  //   - So a manager that is **continuously updating** (after start, before stop) or has
  //     **unsettled Promises** is held by this class until it stops or they settle. Otherwise a
  //     manager used briefly inside a function would quietly stop after some garbage collection.
  //   - A manager with only listeners attached, neither updating nor with a request waiting, is
  //     held by nobody, like any other object: adding listeners doesn't change an object's lifetime.
  const waiting = new WeakMap();   // manager -> number of unsettled Promises

  const Manager = globalThis.CLLocationManager;
  const proto = Manager.prototype;
  const accDesc = Object.getOwnPropertyDescriptor(proto, 'desiredAccuracy');
  const distDesc = Object.getOwnPropertyDescriptor(proto, 'distanceFilter');
  const locDesc = Object.getOwnPropertyDescriptor(proto, 'location');
  const nativeStart = proto.startUpdatingLocation;
  const nativeStop = proto.stopUpdatingLocation;

  extendNativePrototype(Manager, class {
    get desiredAccuracy() { return accDesc.get.call(this); }
    set desiredAccuracy(value) { accDesc.set.call(this, toNumberOrName(value, 'desiredAccuracy')); }
    get distanceFilter() { return distDesc.get.call(this); }
    set distanceFilter(value) { distDesc.set.call(this, toNumberOrName(value, 'distanceFilter')); }
    get location() { return toLocation(locDesc.get.call(this)); }
    requestWhenInUseAuthorization() {
      if (this == null || native.handleOf(this) === undefined) {
        throw new TypeError('requestWhenInUseAuthorization: Illegal invocation');
      }
      return whileWaiting(this, nativeCallAsync(this, 'requestWhenInUseAuthorization', []));
    }
    startUpdatingLocation() {
      nativeStart.call(this);
      ownOne(Manager, 'updating', this);
    }
    stopUpdatingLocation() {
      nativeStop.call(this);
      disown(Manager, 'updating', this);
    }
    requestLocation() {
      if (this == null || native.handleOf(this) === undefined) {
        throw new TypeError('requestLocation: Illegal invocation');
      }
      return whileWaiting(this, nativeCallAsync(this, 'requestLocation', []).then(toLocation));
    }
  });

  // While a Promise is unsettled, the class holds the manager. A manager can have several waiting,
  // so keep a count. After settling, pass the result on as is: a rejection stays a rejection, and if
  // nobody handles it, it is reported as an unhandled rejection as usual
  function whileWaiting(manager, promise) {
    waiting.set(manager, (waiting.get(manager) || 0) + 1);
    ownOne(Manager, 'waiting', manager);
    const release = () => {
      const left = waiting.get(manager) - 1;
      waiting.set(manager, left);
      if (left === 0) disown(Manager, 'waiting', manager);
    };
    return promise.then(
      (value) => { release(); return value; },
      (error) => { release(); throw error; });
  }
})
