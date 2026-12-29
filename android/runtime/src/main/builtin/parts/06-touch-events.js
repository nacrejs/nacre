// MotionEvent and TouchInterceptEvent event classes (native px coordinates).
(function (ctx) {
  'use strict';

  const { Event, defineEventClass } = ctx;

  const TOOL_TYPES = new Set(['unknown', 'finger', 'stylus', 'mouse', 'eraser']);

  function copyCoords(raw) {
    const o = raw && typeof raw === 'object' ? raw : {};
    return {
      x: typeof o.x === 'number' && Number.isFinite(o.x) ? o.x : 0,
      y: typeof o.y === 'number' && Number.isFinite(o.y) ? o.y : 0,
      pressure: typeof o.pressure === 'number' && Number.isFinite(o.pressure) ? o.pressure : 1,
      size: typeof o.size === 'number' && Number.isFinite(o.size) ? o.size : 0,
      touchMajor: typeof o.touchMajor === 'number' && Number.isFinite(o.touchMajor) ? o.touchMajor : 0,
      touchMinor: typeof o.touchMinor === 'number' && Number.isFinite(o.touchMinor) ? o.touchMinor : 0,
      toolMajor: typeof o.toolMajor === 'number' && Number.isFinite(o.toolMajor) ? o.toolMajor : 0,
      toolMinor: typeof o.toolMinor === 'number' && Number.isFinite(o.toolMinor) ? o.toolMinor : 0,
      orientation: typeof o.orientation === 'number' && Number.isFinite(o.orientation) ? o.orientation : 0,
    };
  }

  function copyPointer(raw) {
    const o = raw && typeof raw === 'object' ? raw : {};
    const c = copyCoords(o);
    return Object.freeze({
      id: typeof o.id === 'number' && Number.isFinite(o.id) ? Math.trunc(o.id) : 0,
      x: c.x,
      y: c.y,
      screenX: typeof o.screenX === 'number' && Number.isFinite(o.screenX) ? o.screenX : c.x,
      screenY: typeof o.screenY === 'number' && Number.isFinite(o.screenY) ? o.screenY : c.y,
      pressure: c.pressure,
      size: c.size,
      touchMajor: c.touchMajor,
      touchMinor: c.touchMinor,
      toolMajor: c.toolMajor,
      toolMinor: c.toolMinor,
      orientation: c.orientation,
      toolType: TOOL_TYPES.has(o.toolType) ? o.toolType : 'unknown',
    });
  }

  const MotionEvent = defineEventClass('MotionEvent', Event, {
    pointers: [(v) => Object.freeze(Array.isArray(v) ? v.map(copyPointer) : []), Object.freeze([])],
    actionIndex: [(v) => (v == null ? null : Math.trunc(Number(v))), null],
    downTime: ['number', 0],
    eventTime: ['number', 0],
    history: [(v) => Object.freeze(Array.isArray(v) ? v.map((h) => Object.freeze({
      eventTime: h && typeof h.eventTime === 'number' ? h.eventTime : 0,
      pointers: Object.freeze(h && Array.isArray(h.pointers) ? h.pointers.map((p) => Object.freeze(copyCoords(p))) : []),
    })) : []), Object.freeze([])],
  });

  defineEventClass('TouchInterceptEvent', Event, {
    motionEvent: ['MotionEvent?', null],
  });

  defineEventClass('ScrollEvent', Event, {
    scrollX: ['number', 0],
    scrollY: ['number', 0],
    oldScrollX: ['number', 0],
    oldScrollY: ['number', 0],
  });

  defineEventClass('InputEvent', Event, {
    text: ['string', ''],
  });

  defineEventClass('EditorActionEvent', Event, {
    action: ['string', 'unspecified'],
  });

  defineEventClass('WindowInsetsEvent', Event, {
    insets: ['any', null],
  });

  defineEventClass('NetworkEvent', Event, {
    network: ['any', null],
  });

  defineEventClass('NetworkCapabilitiesEvent', Event, {
    capabilities: ['any', null],
  });

  defineEventClass('NetworkBlockedEvent', Event, {
    blocked: ['boolean', false],
  });

  defineEventClass('ScrollStateEvent', Event, {
    state: ['string', 'idle'],
  });

  ctx.MotionEvent = MotionEvent;
})
