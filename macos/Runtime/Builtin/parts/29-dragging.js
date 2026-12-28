// Event-field conversion for NSDraggingEvent pasteboard tokens on macOS.
(function (ctx) {
  'use strict';

  const View = globalThis.NSView;
  if (typeof View !== 'function') return;

  const takeDraggingPasteboard = View.prototype.__takeDraggingPasteboard;
  delete View.prototype.__takeDraggingPasteboard;

  ctx.eventFieldConverters.set('NSDraggingEvent', (init, wrapper) => {
    if (init && 'draggingPasteboardToken' in init) {
      const token = init.draggingPasteboardToken;
      delete init.draggingPasteboardToken;
      if (typeof takeDraggingPasteboard === 'function' && typeof token === 'number' && token > 0) {
        init.draggingPasteboard = takeDraggingPasteboard.call(wrapper, token);
      }
    }
    return init;
  });
});
