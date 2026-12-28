// macOS runtime event classes.
(function (ctx) {
  'use strict';

  const { Event, defineEventClass } = ctx;

  defineEventClass('CAAnimationEvent', Event, { finished: ['boolean', false] });
  defineEventClass('CADisplayLinkEvent', Event, { frame: ['any', null] });
  defineEventClass('WKScriptMessageEvent', Event, {
    name: ['string', ''],
    body: ['any', null],
    webView: ['WKWebView?', null],
    isMainFrame: ['boolean', true],
  });
  defineEventClass('WKNavigationActionEvent', Event, {
    url: ['string', ''],
    isMainFrame: ['boolean', true],
    navigationType: ['string', 'other'],
  });
  defineEventClass('WKNavigationCommitEvent', Event, { statusCode: ['number', -1] });
  defineEventClass('WKNavigationFailEvent', Event, {
    errorCode: ['number', 0],
    errorDescription: ['string', ''],
    url: ['string', ''],
  });
  defineEventClass('NSTrackingAreaEvent', Event, { nativeEvent: ['NSEvent?', null] });

  const NSGestureRecognizerEvent = defineEventClass('NSGestureRecognizerEvent', Event, {
    location: ['CGPoint?', null],
  });
  defineEventClass('NSDraggingEvent', Event, {
    draggingLocation: ['CGPoint?', null],
    draggingSourceOperationMask: ['frozenArray', () => Object.freeze([])],
    draggingPasteboard: ['NSPasteboard?', null],
    draggingSequenceNumber: ['integer', 0],
    dropOperation: ['string', 'none'],
  }, { writable: ['dropOperation'] });
  defineEventClass('NSPanGestureRecognizerEvent', NSGestureRecognizerEvent, {
    translation: ['CGPoint?', null], velocity: ['CGPoint?', null],
  });
  defineEventClass('NSMagnificationGestureRecognizerEvent', NSGestureRecognizerEvent, {
    magnification: ['number', 0],
  });
  defineEventClass('NSRotationGestureRecognizerEvent', NSGestureRecognizerEvent, {
    rotation: ['number', 0],
  });

  const OpenURLEvent = defineEventClass('OpenURLEvent', Event, {
    url: ['string', ''],
    urls: ['frozenArray', () => Object.freeze([])],
  });
  const ApplicationReopenEvent = defineEventClass('ApplicationReopenEvent', Event, {
    hasVisibleWindows: ['boolean', false],
  });

  Object.assign(ctx, { ApplicationReopenEvent, OpenURLEvent });
});
