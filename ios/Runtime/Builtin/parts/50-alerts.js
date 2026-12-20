// Minimal JS shim for UIActivityViewController item normalization and completion event fields.
// All classes (UIAlertAction, UIAlertController, UIActivityViewController) are registered natively
// in NacrePresentationAlertsGen.mm / NacrePresentationAlertsBridge.mm.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    URL,
    define,
    describeValue,
    eventFieldConverters,
    has,
    toText,
  } = ctx;

  function activityItemArgs(items) {
    if (!Array.isArray(items)) {
      throw new TypeError('activityItems must be an array, got ' + describeValue(items));
    }
    return items.map((item, i) => {
      if (item instanceof UIImage) return item;
      if (item instanceof URL) return { url: item.href };
      if (typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean') {
        return { text: toText(item) };
      }
      throw new TypeError(
        'activityItems[' + i + '] must be a string, URL or UIImage, got ' + describeValue(item));
    });
  }

  eventFieldConverters.set('UIActivityViewControllerCompletionEvent', (init, controller) => {
    const out = { ...init };
    if (out.activityError != null && typeof out.activityError === 'object' &&
        !(out.activityError instanceof Error) && has(out.activityError, 'message')) {
      const e = new NSError(out.activityError.message, {
        domain: out.activityError.domain, code: out.activityError.code,
      });
      if (controller && controller.constructor && controller.constructor.name) {
        out.activityError = e;
      } else {
        out.activityError = e;
      }
    }
    return out;
  });

  const NativeActivityViewController = globalThis.UIActivityViewController;
  define(globalThis, 'UIActivityViewController', new Proxy(NativeActivityViewController, {
    construct(target, args, newTarget) {
      const [activityItems, options] = args;
      const o = options == null ? {} : options;
      if (has(o, 'applicationActivities') && o.applicationActivities != null) {
        throw new TypeError('applicationActivities is not supported yet: UIActivity is not exposed');
      }
      return Reflect.construct(target, [activityItemArgs(activityItems)], newTarget);
    },
  }));
})
