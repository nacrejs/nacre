// JS wrappers and ScaleGestureEvent for VelocityTracker and ScaleGestureDetector.
(function (ctx) {
  'use strict';

  const { Event, define, defineEventClass } = ctx;

  defineEventClass('ScaleGestureEvent', Event, {
    scaleFactor: ['number', 1],
    focusX: ['number', 0],
    focusY: ['number', 0],
    currentSpan: ['number', 0],
    previousSpan: ['number', 0],
    currentSpanX: ['number', 0],
    currentSpanY: ['number', 0],
    previousSpanX: ['number', 0],
    previousSpanY: ['number', 0],
    eventTime: ['number', 0],
    timeDelta: ['number', 0],
    isInProgress: ['boolean', false],
  });

  function serializeMotionEvent(event, where) {
    if (typeof MotionEvent !== 'function' || !(event instanceof MotionEvent)) {
      throw new TypeError(where + ': parameter 1 is not of type \'MotionEvent\'');
    }
    return {
      type: event.type,
      json: JSON.stringify({
        actionIndex: event.actionIndex === null ? 0 : event.actionIndex,
        downTime: event.downTime,
        eventTime: event.eventTime,
        pointers: event.pointers.map((p) => ({
          id: p.id,
          x: p.x,
          y: p.y,
          pressure: p.pressure,
          size: p.size,
          touchMajor: p.touchMajor,
          touchMinor: p.touchMinor,
          toolMajor: p.toolMajor,
          toolMinor: p.toolMinor,
          orientation: p.orientation,
          toolType: p.toolType,
        })),
      }),
    };
  }

  if (typeof VelocityTracker === 'function') {
    const proto = VelocityTracker.prototype;
    const rawAdd = proto._addMovementJson;
    delete proto._addMovementJson;
    define(proto, 'addMovement', function addMovement(event) {
      const { type, json } = serializeMotionEvent(event, "Failed to execute 'addMovement' on 'VelocityTracker'");
      rawAdd.call(this, type, json);
    });
  }

  if (typeof ScaleGestureDetector === 'function') {
    const proto = ScaleGestureDetector.prototype;
    const rawTouch = proto._onTouchEventJson;
    delete proto._onTouchEventJson;
    define(proto, 'onTouchEvent', function onTouchEvent(event) {
      const { type, json } = serializeMotionEvent(event, "Failed to execute 'onTouchEvent' on 'ScaleGestureDetector'");
      return rawTouch.call(this, type, json);
    });
  }
})
