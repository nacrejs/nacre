// The JS half of notifications: UNUserNotificationCenter and the set of values around it.
//
// This is **the capability package's own part**: it isn't in the core but ships with
// NacreUserNotifications.framework (Builtin/parts/). It is written like the core parts, with the
// whole file one function expression, and the runtime calls it once with the same ctx after all of
// the core parts have run.
//
// Only the notification center is a wrapper of a native object. Content, triggers, requests,
// notifications, user responses and settings are values on the JS side: on the system side they
// are either immutable or copied as soon as they are handed to the system, so what crosses the
// bridge is a JSON copy (see NacreUserNotifications.mm).
(function (ctx) {
  'use strict';

  const {
    define,
    describeValue,
    eventFieldConverters,
    extendNativePrototype,
    has,
    native,
    nativeCallAsync,
    toBoolean,
    toInteger,
    toNumber,
    toText,
  } = ctx;

  // A token only this file can get: value constructors check for it, so nothing outside can new
  // them
  const kInternal = Symbol('UserNotifications');
  // Values genuinely created by this file. instanceof can be fooled
  // (Object.create(X.prototype)); this can't
  const genuine = new WeakSet();

  function illegal(name, how) {
    return new TypeError('Illegal constructor: ' + name + ' ' + how);
  }
  // Following the rule for existing structs: fields read-only, writing throws
  function readOnlyField(target, name, read) {
    Object.defineProperty(target, name, {
      enumerable: true,
      get: read,
      set() { throw new TypeError(name + ' is read-only'); },
    });
  }
  // No fields can be added after creation, and it is recorded as "genuine"
  function seal(value) {
    genuine.add(value);
    return Object.preventExtensions(value);
  }
  function deepFreeze(value) {
    if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      for (const key of Object.keys(value)) deepFreeze(value[key]);
    }
    return value;
  }

  // ---------- Sounds ----------
  //
  // Only the default one for now. When a notification from the system carries another sound (a
  // remote push specified a sound file), it reads as a different UNNotificationSound: you can tell
  // "there is a sound and it isn't the default", but not which file (the system doesn't expose that
  // name)
  let defaultSound = null;
  const UNNotificationSound = define(globalThis, 'UNNotificationSound',
    class UNNotificationSound {
      constructor(token) {
        if (token !== kInternal) {
          throw illegal('UNNotificationSound', 'cannot be constructed; use ' +
                        'UNNotificationSound.defaultSound');
        }
        Object.freeze(this);
      }
      // In the header it is a class property (@property(class, readonly)), hence a getter
      static get defaultSound() { return defaultSound; }
      static set defaultSound(value) {
        throw new TypeError('defaultSound is read-only');
      }
      toString() {
        return this === defaultSound ? 'UNNotificationSound(default)' : 'UNNotificationSound';
      }
    });
  defaultSound = new UNNotificationSound(kInternal);

  // ---------- Content ----------
  const CONTENT_FIELDS = ['title', 'subtitle', 'body', 'badge', 'sound', 'threadIdentifier',
                          'userInfo'];
  const EMPTY_INFO = Object.freeze({});

  // userInfo: stores a copy. Values first go through the check shared for arbitrary data handed to
  // native code (core's 07-plain-data.js, shared by five entry points): only strings, finite
  // numbers, booleans, arrays and plain objects are accepted, and not null either, because the
  // system requires property-list types here and property lists have no "empty". Members whose
  // value is undefined are treated as absent
  function copyInfo(value) {
    if (value === null || typeof value !== 'object') return value;
    if (Array.isArray(value)) return Object.freeze(value.map(copyInfo));
    const out = {};
    for (const key of Object.keys(value)) {
      if (value[key] === undefined) continue;
      out[key] = copyInfo(value[key]);
    }
    return Object.freeze(out);
  }

  const convertContent = {
    title: toText,
    subtitle: toText,
    body: toText,
    threadIdentifier: toText,
    // An integer, or null (leave the badge alone). Negative numbers mean nothing and aren't accepted
    badge(value) {
      if (value == null) return null;
      const n = toInteger(value, 'badge');
      if (n < 0) throw new TypeError('badge must not be negative, got ' + describeValue(value));
      return n;
    },
    sound(value) {
      if (value == null) return null;
      if (value !== defaultSound) {
        throw new TypeError('sound must be UNNotificationSound.defaultSound or null, got ' +
                            (genuine.has(value) || value instanceof UNNotificationSound
                              ? 'a sound that came from a delivered notification'
                              : describeValue(value)));
      }
      return value;
    },
    userInfo(value) {
      if (value == null) return EMPTY_INFO;
      if (typeof value !== 'object' || Array.isArray(value)) {
        throw new TypeError('userInfo must be a plain object, got ' + describeValue(value));
      }
      ctx.checkPlainData(value, 'userInfo', { verb: 'stored' });
      return copyInfo(value);
    },
  };

  // The read-only class: content read from requests and delivered notifications.
  // The mutable subclass shares this constructor; the only difference is whether fields can be
  // written
  const UNNotificationContent = define(globalThis, 'UNNotificationContent',
    class UNNotificationContent {
      constructor(token, state) {
        if (token !== kInternal) {
          throw illegal('UNNotificationContent', 'is read from a request or a notification; ' +
                        'write content with new UNMutableNotificationContent()');
        }
        const mutable = new.target !== UNNotificationContent;
        const fields = state || {
          title: '', subtitle: '', body: '', badge: null, sound: null, threadIdentifier: '',
          userInfo: EMPTY_INFO,
        };
        for (const name of CONTENT_FIELDS) {
          if (mutable) {
            Object.defineProperty(this, name, {
              enumerable: true,
              get: () => fields[name],
              set: (value) => { fields[name] = convertContent[name](value); },
            });
          } else {
            readOnlyField(this, name, () => fields[name]);
          }
        }
        // A JS subclass of UNMutableNotificationContent adds its own fields after super() returns,
        // so only the runtime's own two classes are sealed. A subclass's object is still genuine:
        // it was built here, and a request takes a snapshot of its content fields
        if (new.target === UNNotificationContent || new.target === UNMutableNotificationContent) {
          seal(this);
        } else {
          genuine.add(this);
        }
      }
    });

  const UNMutableNotificationContent = define(globalThis, 'UNMutableNotificationContent',
    class UNMutableNotificationContent extends UNNotificationContent {
      constructor() {
        // It can be subclassed in JS like native classes. What a subclass adds doesn't cross the
        // bridge: a request takes a snapshot of the content fields, and what comes back in a
        // request is a plain UNNotificationContent
        super(kInternal, null);
      }
    });

  // A read-only copy of the content at this moment. Changing the original content after the request
  // is created doesn't change the request's (in ObjC, request.content is marked copy)
  function snapshot(content) {
    if (!(content instanceof UNMutableNotificationContent)) return content;
    const state = {};
    for (const name of CONTENT_FIELDS) state[name] = content[name];
    return new UNNotificationContent(kInternal, state);
  }

  // ---------- Triggers ----------
  const HOW_TO_TRIGGER = 'cannot be constructed with new; use ' +
    'UNTimeIntervalNotificationTrigger.triggerWithTimeInterval() or ' +
    'UNCalendarNotificationTrigger.triggerWithDateMatchingComponents()';

  // The trigger classes this package defines. new on a JS subclass throws too, and the error names
  // the nearest of these, not the subclass
  const triggerClasses = new Set();
  function triggerNameOf(newTarget) {
    for (let c = newTarget; typeof c === 'function'; c = Object.getPrototypeOf(c)) {
      if (triggerClasses.has(c)) return c.name;
    }
    return 'UNNotificationTrigger';
  }

  // The parent class of the three kinds of trigger. A trigger of an unrecognized kind (location
  // triggers, not done in this package) reads as this class itself
  const UNNotificationTrigger = define(globalThis, 'UNNotificationTrigger',
    class UNNotificationTrigger {
      constructor(token, repeats) {
        if (token !== kInternal) throw illegal(triggerNameOf(new.target), HOW_TO_TRIGGER);
        readOnlyField(this, 'repeats', () => repeats);
      }
    });

  // After a number of seconds
  const UNTimeIntervalNotificationTrigger = define(globalThis,
    'UNTimeIntervalNotificationTrigger',
    class UNTimeIntervalNotificationTrigger extends UNNotificationTrigger {
      constructor(token, timeInterval, repeats) {
        super(token, repeats);
        readOnlyField(this, 'timeInterval', () => timeInterval);
        seal(this);
      }
      // triggerWithTimeInterval:repeats:. repeats may be omitted, meaning no repeat
      static triggerWithTimeInterval(timeInterval, options) {
        const seconds = toNumber(timeInterval, 'timeInterval');
        const repeats = toBoolean((options == null ? {} : options).repeats);
        // These two are the system's requirements. The system throws an ObjC exception (measured on a
        // Mac); stop it here as a TypeError, reported on the line that creates the trigger
        if (seconds <= 0) {
          throw new TypeError('triggerWithTimeInterval: timeInterval must be greater than 0, ' +
                              'got ' + describeValue(timeInterval));
        }
        if (repeats && seconds < 60) {
          throw new TypeError('triggerWithTimeInterval: timeInterval must be at least 60 ' +
                              'seconds when repeats is true, got ' + describeValue(timeInterval));
        }
        return new UNTimeIntervalNotificationTrigger(kInternal, seconds, repeats);
      }
    });

  // Date components. Names are NSDateComponents' property names
  const DATE_COMPONENTS = ['era', 'year', 'month', 'day', 'hour', 'minute', 'second',
                           'nanosecond', 'weekday', 'weekdayOrdinal', 'quarter', 'weekOfMonth',
                           'weekOfYear', 'yearForWeekOfYear', 'dayOfYear'];
  // A plain object carrying only the components that were written. null and undefined both mean
  // "not written": on the system side "this component isn't specified" is a special number, and JS
  // gets "no such key"
  function dateComponentsArg(value) {
    const plain = value !== null && typeof value === 'object' && !Array.isArray(value) &&
                  (Object.getPrototypeOf(value) === Object.prototype ||
                   Object.getPrototypeOf(value) === null);
    if (!plain) {
      throw new TypeError('dateComponents must be a plain object such as { hour: 8, ' +
                          'minute: 30 }, got ' + describeValue(value));
    }
    for (const key of Object.keys(value)) {
      if (!DATE_COMPONENTS.includes(key)) {
        throw new TypeError('dateComponents has no component "' + key + '"; expected one of: ' +
                            DATE_COMPONENTS.join(' / '));
      }
    }
    const out = {};
    // Placed in a fixed order, so the order of keys read doesn't depend on how they were written
    for (const key of DATE_COMPONENTS) {
      if (value[key] == null) continue;
      out[key] = toInteger(value[key], 'dateComponents.' + key);
    }
    return Object.freeze(out);
  }

  // Matches date components
  const UNCalendarNotificationTrigger = define(globalThis, 'UNCalendarNotificationTrigger',
    class UNCalendarNotificationTrigger extends UNNotificationTrigger {
      constructor(token, dateComponents, repeats) {
        super(token, repeats);
        readOnlyField(this, 'dateComponents', () => dateComponents);
        seal(this);
      }
      // triggerWithDateMatchingComponents:repeats:
      static triggerWithDateMatchingComponents(dateComponents, options) {
        const components = dateComponentsArg(dateComponents);
        const repeats = toBoolean((options == null ? {} : options).repeats);
        return new UNCalendarNotificationTrigger(kInternal, components, repeats);
      }
    });

  // Notifications from remote pushes carry this in their request. Only readable from notifications
  // the system gives
  const UNPushNotificationTrigger = define(globalThis, 'UNPushNotificationTrigger',
    class UNPushNotificationTrigger extends UNNotificationTrigger {
      constructor(token, repeats) {
        super(token, repeats);
        seal(this);
      }
    });

  triggerClasses.add(UNNotificationTrigger)
    .add(UNTimeIntervalNotificationTrigger)
    .add(UNCalendarNotificationTrigger)
    .add(UNPushNotificationTrigger);

  // ---------- Requests ----------
  const UNNotificationRequest = define(globalThis, 'UNNotificationRequest',
    class UNNotificationRequest {
      constructor(token, identifier, content, trigger) {
        if (token !== kInternal) {
          throw illegal('UNNotificationRequest', 'cannot be constructed with new; use ' +
                        'UNNotificationRequest.requestWithIdentifier()');
        }
        readOnlyField(this, 'identifier', () => identifier);
        readOnlyField(this, 'content', () => content);
        readOnlyField(this, 'trigger', () => trigger);
        seal(this);
      }
      // requestWithIdentifier:content:trigger:
      static requestWithIdentifier(identifier, options) {
        const id = toText(identifier);
        const o = options == null ? {} : options;
        if (!has(o, 'content')) {
          throw new TypeError('requestWithIdentifier needs { content }');
        }
        const content = o.content;
        if (content === null || typeof content !== 'object' || !genuine.has(content) ||
            !(content instanceof UNNotificationContent)) {
          throw new TypeError('requestWithIdentifier: content must be a UNNotificationContent, ' +
                              'got ' + describeValue(content));
        }
        // Content read from a delivered notification can be reused, unless it carries a non-default
        // sound: that sound can't be created on this side
        if (content.sound !== null && content.sound !== defaultSound) {
          throw new TypeError('requestWithIdentifier: this content carries a sound that came ' +
                              'from a delivered notification and cannot be scheduled again');
        }
        let trigger = null;
        if (o.trigger != null) {
          trigger = o.trigger;
          const ok = typeof trigger === 'object' && genuine.has(trigger) &&
                     (trigger instanceof UNTimeIntervalNotificationTrigger ||
                      trigger instanceof UNCalendarNotificationTrigger);
          if (!ok) {
            throw new TypeError(
              'requestWithIdentifier: trigger must be a UNTimeIntervalNotificationTrigger, a ' +
              'UNCalendarNotificationTrigger or null, got ' +
              (trigger instanceof UNNotificationTrigger ? 'a trigger that cannot be scheduled'
                                                        : describeValue(trigger)));
          }
        }
        return new UNNotificationRequest(kInternal, id, snapshot(content), trigger);
      }
    });

  // ---------- Three values only the system can provide ----------
  const UNNotification = define(globalThis, 'UNNotification', class UNNotification {
    constructor(token, date, request) {
      if (token !== kInternal) {
        throw illegal('UNNotification', 'comes from the system (delivered notifications and ' +
                      'the notification events)');
      }
      // A new Date on every read: Date is mutable, and with a shared one, changing it would change the
      // notification
      readOnlyField(this, 'date', () => new Date(date));
      readOnlyField(this, 'request', () => request);
      seal(this);
    }
  });

  const UNNotificationResponse = define(globalThis, 'UNNotificationResponse',
    class UNNotificationResponse {
      constructor(token, actionIdentifier, notification) {
        if (token !== kInternal) {
          throw illegal('UNNotificationResponse', 'comes from the ' +
                        'notificationclick event');
        }
        readOnlyField(this, 'actionIdentifier', () => actionIdentifier);
        readOnlyField(this, 'notification', () => notification);
        seal(this);
      }
    });

  const SETTINGS_FIELDS = [
    'authorizationStatus', 'soundSetting', 'badgeSetting', 'alertSetting',
    'notificationCenterSetting', 'lockScreenSetting', 'carPlaySetting', 'criticalAlertSetting',
    'announcementSetting', 'timeSensitiveSetting', 'scheduledDeliverySetting',
    'directMessagesSetting', 'alertStyle', 'showPreviewsSetting',
    'providesAppNotificationSettings',
  ];
  const UNNotificationSettings = define(globalThis, 'UNNotificationSettings',
    class UNNotificationSettings {
      constructor(token, fields) {
        if (token !== kInternal) {
          throw illegal('UNNotificationSettings', 'comes from ' +
                        'UNUserNotificationCenter.getNotificationSettings()');
        }
        for (const name of SETTINGS_FIELDS) {
          const value = fields[name];
          readOnlyField(this, name, () => value);
        }
        seal(this);
      }
    });

  // ---------- Crossing the bridge: value <-> JSON ----------
  function requestToWire(request) {
    const content = request.content;
    const trigger = request.trigger;
    let wireTrigger = null;
    if (trigger instanceof UNTimeIntervalNotificationTrigger) {
      wireTrigger = { type: 'timeInterval', timeInterval: trigger.timeInterval,
                      repeats: trigger.repeats };
    } else if (trigger instanceof UNCalendarNotificationTrigger) {
      wireTrigger = { type: 'calendar', dateComponents: trigger.dateComponents,
                      repeats: trigger.repeats };
    }
    return {
      identifier: request.identifier,
      content: {
        title: content.title,
        subtitle: content.subtitle,
        body: content.body,
        badge: content.badge,
        sound: content.sound === null ? null : 'default',
        threadIdentifier: content.threadIdentifier,
        userInfo: content.userInfo,
      },
      trigger: wireTrigger,
    };
  }

  function contentFromWire(wire) {
    let sound = null;
    if (wire.sound === 'default') sound = defaultSound;
    else if (wire.sound != null) sound = new UNNotificationSound(kInternal);
    return new UNNotificationContent(kInternal, {
      title: wire.title,
      subtitle: wire.subtitle,
      body: wire.body,
      badge: wire.badge,
      sound,
      threadIdentifier: wire.threadIdentifier,
      // Kept as the system gave it (a remote push payload can contain null), just frozen
      userInfo: deepFreeze(wire.userInfo == null ? {} : wire.userInfo),
    });
  }
  function triggerFromWire(wire) {
    if (wire == null) return null;
    const repeats = wire.repeats === true;
    if (wire.type === 'timeInterval') {
      return new UNTimeIntervalNotificationTrigger(kInternal, wire.timeInterval, repeats);
    }
    if (wire.type === 'calendar') {
      const components = {};
      for (const key of DATE_COMPONENTS) {
        if (wire.dateComponents[key] != null) components[key] = wire.dateComponents[key];
      }
      return new UNCalendarNotificationTrigger(kInternal, Object.freeze(components), repeats);
    }
    if (wire.type === 'push') return new UNPushNotificationTrigger(kInternal, repeats);
    return seal(new UNNotificationTrigger(kInternal, repeats));
  }
  function requestFromWire(wire) {
    return new UNNotificationRequest(kInternal, wire.identifier, contentFromWire(wire.content),
                                     triggerFromWire(wire.trigger));
  }
  function notificationFromWire(wire) {
    return new UNNotification(kInternal, wire.date, requestFromWire(wire.request));
  }
  function responseFromWire(wire) {
    return new UNNotificationResponse(kInternal, wire.actionIdentifier,
                                      notificationFromWire(wire.notification));
  }

  // Event classes. Fields cross the bridge as plain objects and are turned into the types above here
  ctx.defineEventClass('UNNotificationPresentEvent', ctx.Event, { notification: ['UNNotification?', null] });
  ctx.defineEventClass('UNNotificationResponseEvent', ctx.Event,
                       { response: ['UNNotificationResponse?', null] });
  eventFieldConverters.set('UNNotificationPresentEvent', (fields) => ({
    notification: notificationFromWire(fields.notification),
  }));
  eventFieldConverters.set('UNNotificationResponseEvent', (fields) => ({
    response: responseFromWire(fields.response),
  }));

  // ---------- Arguments ----------
  // A list of names (bitmasks are string arrays on the JS side). Native code decides whether the
  // names are known; the table is on its side
  function nameList(value, what) {
    if (value == null || typeof value !== 'object' ||
        typeof value[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ' must be an array of names, got ' + describeValue(value));
    }
    return Array.from(value);
  }
  // A list of identifiers. Values inside are converted as strings
  function identifierList(value, what) {
    if (value == null || typeof value !== 'object' ||
        typeof value[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': identifiers must be an array of strings, got ' +
                          describeValue(value));
    }
    return Array.from(value, toText);
  }

  // ---------- UNUserNotificationCenter ----------
  //
  // Native class is registered in NacreUserNotifications.mm. Keep the single center wrapper alive
  // in closure so notification listeners are never dropped across GC, and wrap identifier lists &
  // async Promise methods cleanly.
  const Center = globalThis.UNUserNotificationCenter;
  const nativeCurrentCenter = Center.currentNotificationCenter;
  let current = null;

  define(Center, 'currentNotificationCenter', function currentNotificationCenter() {
    if (current === null) {
      current = nativeCurrentCenter.call(Center);
    }
    return current;
  });

  const checkAuthorizationOptions = Center.prototype.__checkAuthorizationOptions;
  delete Center.prototype.__checkAuthorizationOptions;
  const nativeRemovePendingIds = Center.prototype.removePendingNotificationRequestsWithIdentifiers;
  const nativeRemoveDeliveredIds = Center.prototype.removeDeliveredNotificationsWithIdentifiers;

  function requireCenter(receiver, what) {
    if (receiver == null || native.handleOf(receiver) === undefined) {
      throw new TypeError(what + ': Illegal invocation');
    }
  }

  // Forward iterables (e.g. Set) to array of names on foregroundPresentationOptions setter if set.
  const fpoDesc = Object.getOwnPropertyDescriptor(Center.prototype, 'foregroundPresentationOptions');
  if (fpoDesc && fpoDesc.get && fpoDesc.set) {
    const nativeFpoSet = fpoDesc.set;
    Object.defineProperty(Center.prototype, 'foregroundPresentationOptions', {
      enumerable: fpoDesc.enumerable,
      configurable: true,
      get: fpoDesc.get,
      set(value) {
        nativeFpoSet.call(this, nameList(value, 'foregroundPresentationOptions'));
      },
    });
  }

  extendNativePrototype(Center, class UNUserNotificationCenter {
    requestAuthorizationWithOptions(options) {
      requireCenter(this, 'requestAuthorizationWithOptions');
      const names = nameList(options, 'requestAuthorizationWithOptions: options');
      checkAuthorizationOptions.call(this, names);
      return nativeCallAsync(this, 'requestAuthorizationWithOptions:', [names]);
    }
    getNotificationSettings() {
      requireCenter(this, 'getNotificationSettings');
      return nativeCallAsync(this, 'getNotificationSettings', [])
        .then((fields) => new UNNotificationSettings(kInternal, fields));
    }

    addNotificationRequest(request) {
      requireCenter(this, 'addNotificationRequest');
      if (request === null || typeof request !== 'object' || !genuine.has(request) ||
          !(request instanceof UNNotificationRequest)) {
        throw new TypeError('addNotificationRequest: request must be a UNNotificationRequest, ' +
                            'got ' + describeValue(request));
      }
      return nativeCallAsync(this, 'addNotificationRequest:', [requestToWire(request)])
        .then(() => undefined);
    }

    getPendingNotificationRequests() {
      requireCenter(this, 'getPendingNotificationRequests');
      return nativeCallAsync(this, 'getPendingNotificationRequests', [])
        .then((list) => list.map(requestFromWire));
    }
    removePendingNotificationRequestsWithIdentifiers(identifiers) {
      requireCenter(this, 'removePendingNotificationRequestsWithIdentifiers');
      nativeRemovePendingIds.call(
        this, identifierList(identifiers, 'removePendingNotificationRequestsWithIdentifiers'));
    }

    getDeliveredNotifications() {
      requireCenter(this, 'getDeliveredNotifications');
      return nativeCallAsync(this, 'getDeliveredNotifications', [])
        .then((list) => list.map(notificationFromWire));
    }
    removeDeliveredNotificationsWithIdentifiers(identifiers) {
      requireCenter(this, 'removeDeliveredNotificationsWithIdentifiers');
      nativeRemoveDeliveredIds.call(
        this, identifierList(identifiers, 'removeDeliveredNotificationsWithIdentifiers'));
    }

    setBadgeCount(count) {
      requireCenter(this, 'setBadgeCount');
      const n = toInteger(count, 'setBadgeCount: count');
      if (n < 0) {
        throw new TypeError('setBadgeCount: count must not be negative, got ' +
                            describeValue(count));
      }
      return nativeCallAsync(this, 'setBadgeCount:', [n]).then(() => undefined);
    }
  });
})
