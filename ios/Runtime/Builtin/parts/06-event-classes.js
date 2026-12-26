// The runtime's own event classes (capability packages keep theirs in their own packages). One
// combination of fields is one class; see core's 05-events.js for how they are defined. Native
// names the class when it fires an event (the eventClass of NacreEmitEvent…), so which event uses
// which class is written in one place only, on the native side.
//
// Each field is [type, default]: the type decides how values in init are converted (see
// 05-events.js), and the default is used when `new` is called without init; events fired by native
// always have every field.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const { Event, defineEventClass } = ctx;

  // ---- Scenes ----
  defineEventClass('SceneEvent', Event, { scene: ['UIWindowScene?', null] });
  defineEventClass('UIWindowSceneGeometryChangeEvent', Event,
                   { previousInterfaceOrientation: ['string', 'unknown'] });
  defineEventClass('UITraitChangeEvent', Event, { previousTraitCollection: ['UITraitCollection?', null] });
  defineEventClass('UIScreenKeyboardEvent', Event, {
    frame: ['CGRect?', null], previousFrame: ['CGRect?', null], duration: ['number', 0],
  });

  // ---- Controls, gestures, scrolling, lists, text ----
  defineEventClass('UIControlTouchEvent', Event, { location: ['CGPoint?', null], tapCount: ['integer', 0] });
  const UIGestureRecognizerEvent = defineEventClass('UIGestureRecognizerEvent', Event, {
    location: ['CGPoint?', null], numberOfTouches: ['integer', 0],
  });
  defineEventClass('UIPanGestureRecognizerEvent', UIGestureRecognizerEvent, {
    translation: ['CGPoint?', null], velocity: ['CGPoint?', null],
  });
  defineEventClass('UIPinchGestureRecognizerEvent', UIGestureRecognizerEvent, {
    scale: ['number', 1], velocity: ['number', 0],
  });
  defineEventClass('UIRotationGestureRecognizerEvent', UIGestureRecognizerEvent, {
    rotation: ['number', 0], velocity: ['number', 0],
  });
  // Where scrolling stops on release: the system needs this value on the spot, and listeners may
  // change it (targetContentOffset is writable)
  defineEventClass('UIScrollViewDragEndEvent', Event, {
    velocity: ['CGPoint?', null], targetContentOffset: ['CGPoint?', null],
  }, { writable: ['targetContentOffset'] });
  defineEventClass('UICollectionViewItemEvent', Event, { indexPath: ['NSIndexPath?', null] });
  // Shared by single-line and multi-line text inputs
  defineEventClass('UITextBeforeInputEvent', Event, {
    range: ['NSRange?', null], replacementString: ['string', ''],
  });
  defineEventClass('UITextViewLinkClickEvent', Event, { url: ['string', ''], range: ['NSRange?', null] });

  // ---- Pages ----
  defineEventClass('UIViewControllerAppearanceEvent', Event, { animated: ['boolean', false] });
  defineEventClass('UINavigationControllerEvent', Event, { viewController: ['UIViewController?', null] });
  defineEventClass('UITabBarControllerEvent', Event, { viewController: ['UIViewController?', null] });
  defineEventClass('UIActivityViewControllerCompletionEvent', Event, {
    activityType: ['string?', null], completed: ['boolean', false], activityError: ['NSError?', null],
  });

  // ---- Animation ----
  defineEventClass('CAAnimationEvent', Event, { finished: ['boolean', false] });
  defineEventClass('CADisplayLinkEvent', Event, { frame: ['any', null] });

  // ---- WebKit ----
  defineEventClass('WKScriptMessageEvent', Event, {
    name: ['string', ''], body: ['any', null], webView: ['WKWebView?', null],
    isMainFrame: ['boolean', true],
  });
  defineEventClass('WKNavigationActionEvent', Event, {
    url: ['string', ''], isMainFrame: ['boolean', true], navigationType: ['string', 'other'],
  });
  defineEventClass('WKNavigationCommitEvent', Event, { statusCode: ['integer', -1] });
  defineEventClass('WKNavigationFailEvent', Event, {
    errorCode: ['integer', 0], errorDescription: ['string', ''], url: ['string', ''],
  });
});
