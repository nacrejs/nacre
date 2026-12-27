// macOS runtime event classes.
(function (ctx) {
  'use strict';

  const { Event, defineEventClass } = ctx;

  defineEventClass('CAAnimationEvent', Event, { finished: ['boolean', false] });
});
