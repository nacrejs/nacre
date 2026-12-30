// Object event sink, internal @event handlers, and native wrapper factory (macOS).
(function (ctx) {
  'use strict';

  const {
    Event,
    dispatchEventOn,
    disown,
    kHandle,
    native,
    nativeClassNames,
    nativeClasses,
    toPoint,
  } = ctx;

  const internalEventHandlers = new Map();
  const payloadField = new Map([['NSTrackingAreaEvent', 'nativeEvent']]);
  const eventFieldConverters = new Map();
  const alwaysEmitted = new Set(['NSWindow', 'WebSocket', 'NSTrackingArea']);
  const takeEventAttachment = typeof NSObject === 'function' ? NSObject.__takeEventAttachment : undefined;
  if (typeof NSObject === 'function' && '__takeEventAttachment' in NSObject) {
    delete NSObject.__takeEventAttachment;
  }

  native.setObjectEventSink(function (wrapper, type, payload, rebuilt, cancelable, answerField,
                                      eventClass) {
    if (payload !== null && typeof payload === 'object' &&
        Array.isArray(payload.__nacreAttachments)) {
      const fields = payload.__nacreAttachments;
      delete payload.__nacreAttachments;
      for (const field of fields) {
        payload[field] = typeof takeEventAttachment === 'function'
          ? takeEventAttachment(field) : null;
      }
    }
    const internal = internalEventHandlers.get(type);
    if (internal !== undefined) {
      return Boolean(internal(wrapper, payload, cancelable));
    }
    if (rebuilt && !alwaysEmitted.has(wrapper.constructor.name)) {
      console.warn('[Nacre] ' + wrapper.constructor.name + ' fired "' + type +
                   '" after its JS wrapper was collected; its listeners are gone ' +
                   'and this event was dropped.');
    }
    let EventClass = Event;
    if (typeof eventClass === 'string') {
      const found = ctx.eventClasses.get(eventClass);
      if (found !== undefined) {
        EventClass = found;
      } else {
        console.warn('[Nacre] the native side fired "' + type + '" as ' + eventClass +
                     ', which is not a known event class; dispatching a plain Event');
      }
    }
    let init = {};
    if (payload !== undefined && payload !== null) {
      const field = payloadField.get(eventClass);
      if (field !== undefined) {
        init[field] = payload;
      } else if (typeof payload === 'object' && Object.getPrototypeOf(payload) === Object.prototype) {
        for (const key of Object.keys(payload)) {
          const value = payload[key];
          const isPoint = value !== null && typeof value === 'object' &&
                          Object.keys(value).length === 2 &&
                          typeof value.x === 'number' && typeof value.y === 'number';
          init[key] = isPoint ? toPoint(value) : value;
        }
      }
    }
    const convert = eventFieldConverters.get(eventClass);
    if (convert !== undefined) init = convert(init, wrapper);
    init.cancelable = cancelable === true;
    const event = new EventClass(type, init);
    dispatchEventOn(wrapper, event);
    if (typeof answerField === 'string') {
      const answer = event[answerField];
      return answer === undefined ? null : answer;
    }
    if (typeof WebSocket === 'function' && wrapper instanceof WebSocket && type === 'close') {
      disown(ctx.application, 'webSockets', wrapper);
    }
    if (type === 'windowwillclose' && typeof NSWindow === 'function' && wrapper instanceof NSWindow &&
        globalThis.NSApplication && globalThis.NSApplication.sharedApplication) {
      disown(globalThis.NSApplication.sharedApplication, 'windows', wrapper);
    }
    return event.defaultPrevented;
  });

  native.setWrapperFactory(function (className, handle) {
    const Cls = nativeClasses[className];
    if (Cls === undefined) return null;
    let Base = Cls;
    while (typeof Base === 'function' && nativeClassNames.has(Base)) {
      Base = Object.getPrototypeOf(Base);
    }
    const wrapper = Cls.prototype instanceof EventTarget
      ? Reflect.construct(typeof Base === 'function' ? Base : EventTarget, [], Cls)
      : Object.create(Cls.prototype);
    Object.defineProperty(wrapper, kHandle, { value: handle });
    return wrapper;
  });

  Object.assign(ctx, {
    alwaysEmitted,
    eventFieldConverters,
    internalEventHandlers,
    payloadField,
  });
});
