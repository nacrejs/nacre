import { assert, caught, customEventWorks } from '../support.js';

export async function stepInputAndGestures() {
  console.log('--- NSEvent Monitor, NSCursor, NSTrackingArea, Focus, Menu & Gestures ---');

  try {
    // 1. NSEvent static & prototype additions
    assert('NSEvent.mouseLocation is CGPoint', NSEvent.mouseLocation instanceof CGPoint, true);
    assert('typeof NSEvent.pressedMouseButtons === number', typeof NSEvent.pressedMouseButtons, 'number');
    for (const prop of [
      'timestamp',
      'window',
      'deltaX',
      'deltaY',
      'deltaZ',
      'hasPreciseScrollingDeltas',
      'isARepeat',
      'magnification',
      'rotation',
      'phase',
      'momentumPhase',
    ]) {
      assert('NSEvent.prototype has ' + prop, prop in NSEvent.prototype, true);
    }

    // NSEvent local monitor validation & lifecycle
    assert(
      'addLocalMonitorForEventsMatchingMask rejects bad mask',
      caught(() => NSEvent.addLocalMonitorForEventsMatchingMask(/** @type {any} */ (['badMask']), { handler: (e) => e })) instanceof TypeError,
      true
    );
    assert(
      'addLocalMonitorForEventsMatchingMask rejects non-function handler',
      caught(() => NSEvent.addLocalMonitorForEventsMatchingMask(['keyDown'], /** @type {any} */ ({ handler: 123 }))) instanceof TypeError,
      true
    );
    assert(
      'removeMonitor rejects non-NSObject',
      caught(() => NSEvent.removeMonitor(/** @type {any} */ ({}))) instanceof TypeError,
      true
    );
    const monitor = NSEvent.addLocalMonitorForEventsMatchingMask(['keyDown', 'leftMouseDown'], {
      handler: (ev) => ev,
    });
    assert('addLocalMonitor returns NSObject token', monitor instanceof NSObject, true);
    if (monitor) {
      NSEvent.removeMonitor(monitor);
      NSEvent.removeMonitor(monitor);
      assert('removeMonitor called cleanly', true, true);
    }

    // End-to-end AppKit local monitor verification: passthrough, swallow (null), and replacement NSEvent.
    const probe = application.nativeModules.get('acceptance-event-probe');
    assert('acceptance-event-probe native module loaded', probe !== null, true);
    if (probe) {
      /** @type {NSEvent | null} */
      let replacementEvent = null;
      /** @type {'passthrough' | 'capture' | 'swallow' | 'replace'} */
      let mode = 'capture';

      const e2eMonitor = NSEvent.addLocalMonitorForEventsMatchingMask(['leftMouseDown'], {
        handler: (ev) => {
          if (mode === 'capture') {
            replacementEvent = ev;
            return undefined;
          }
          if (mode === 'passthrough') {
            return undefined;
          }
          if (mode === 'swallow') {
            return null;
          }
          return replacementEvent;
        },
      });
      assert('e2e localMonitor registered', e2eMonitor instanceof NSObject, true);

      try {
        mode = 'capture';
        const capturedOut = /** @type {any} */ (probe.call('pumpMouseEvent', 42, 84, 3));
        assert('localMonitor passthrough/capture keeps coordinates', capturedOut.dispatched === true && capturedOut.x === 42 && capturedOut.y === 84 && capturedOut.clickCount === 3, true);
        assert('localMonitor captured replacement NSEvent', /** @type {unknown} */ (replacementEvent) instanceof NSEvent, true);

        mode = 'passthrough';
        const passOut = /** @type {any} */ (probe.call('pumpMouseEvent', 15, 25, 1));
        assert('localMonitor undefined passthrough preserves dispatched event', passOut.dispatched === true && passOut.x === 15 && passOut.y === 25 && passOut.clickCount === 1, true);

        mode = 'swallow';
        const swallowOut = /** @type {any} */ (probe.call('pumpMouseEvent', 9, 9, 1));
        assert('localMonitor null swallows event', swallowOut.dispatched, false);

        mode = 'replace';
        const replaceOut = /** @type {any} */ (probe.call('pumpMouseEvent', 77, 11, 1));
        assert('localMonitor replacement delivers replacement NSEvent to AppKit', replaceOut.dispatched === true && replaceOut.x === 42 && replaceOut.y === 84 && replaceOut.clickCount === 3, true);
      } finally {
        if (e2eMonitor) NSEvent.removeMonitor(e2eMonitor);
      }
    }

    // 2. NSCursor
    assert('new NSCursor() throws TypeError', caught(() => new /** @type {any} */ (NSCursor)()) instanceof TypeError, true);
    for (const name of /** @type {const} */ ([
      'arrowCursor',
      'IBeamCursor',
      'IBeamCursorForVerticalLayout',
      'pointingHandCursor',
      'closedHandCursor',
      'openHandCursor',
      'crosshairCursor',
      'disappearingItemCursor',
      'operationNotAllowedCursor',
      'dragLinkCursor',
      'dragCopyCursor',
      'contextualMenuCursor',
      'resizeLeftCursor',
      'resizeRightCursor',
      'resizeLeftRightCursor',
      'resizeUpCursor',
      'resizeDownCursor',
      'resizeUpDownCursor',
      'zoomInCursor',
      'zoomOutCursor',
      'currentCursor',
      'currentSystemCursor',
    ])) {
      assert('NSCursor.' + name + ' is NSCursor', NSCursor[name] instanceof NSCursor, true);
    }
    assert('NSCursor.pointingHandCursor.hotSpot is CGPoint', NSCursor.pointingHandCursor.hotSpot instanceof CGPoint, true);
    NSCursor.pointingHandCursor.push();
    NSCursor.pop();
    NSCursor.arrowCursor.set();
    NSCursor.setHiddenUntilMouseMoves(false);
    assert('NSCursor push/pop/set succeeded', true, true);

    // 3. NSTrackingArea & NSView tracking/menu/focus
    const win = new NSWindow(
      new CGRect(0, 0, 360, 240),
      { styleMask: ['titled', 'closable'], backing: 'buffered', defer: false }
    );
    const content = /** @type {NSView} */ (win.contentView);

    assert('new NSTrackingArea() throws TypeError', caught(() => new /** @type {any} */ (NSTrackingArea)()) instanceof TypeError, true);
    assert(
      'new NSTrackingArea invalid options throws',
      caught(() => new NSTrackingArea(new CGRect(0, 0, 50, 50), { options: /** @type {any} */ (['badOpt']) })) instanceof TypeError,
      true
    );
    const area = new NSTrackingArea(new CGRect(0, 0, 120, 80), {
      options: ['mouseEnteredAndExited', 'mouseMoved', 'cursorUpdate', 'activeInKeyWindow', 'inVisibleRect'],
    });
    assert('area instanceof NSTrackingArea', area instanceof NSTrackingArea, true);
    assert('area.rect.width === 120', area.rect.width, 120);
    assert('area.options includes mouseEnteredAndExited', area.options.includes('mouseEnteredAndExited'), true);

    const onEnter = () => {};
    area.addEventListener('mouseenter', onEnter);
    area.addEventListener('mouseexit', () => {});
    area.addEventListener('mousemove', () => {});
    area.addEventListener('cursorupdate', () => {});
    area.removeEventListener('mouseenter', onEnter);
    assert('NSTrackingAreaEvent exists', typeof NSTrackingAreaEvent, 'function');
    assert('NSTrackingArea custom event works', customEventWorks(area, 'custom:area'), 'once');

    const hostView = new NSView(new CGRect(10, 10, 200, 120));
    content.addSubview(hostView);
    assert('hostView.trackingAreas initially empty', hostView.trackingAreas.length, 0);
    hostView.addTrackingArea(area);
    assert('hostView.trackingAreas length after add', hostView.trackingAreas.length, 1);
    assert('hostView.trackingAreas[0] === area', hostView.trackingAreas[0], area);
    assert(
      'hostView.addTrackingArea rejects non-NSTrackingArea',
      caught(() => hostView.addTrackingArea(/** @type {any} */ ({}))) instanceof TypeError,
      true
    );
    hostView.removeTrackingArea(area);
    assert('hostView.trackingAreas length after remove', hostView.trackingAreas.length, 0);

    // NSView.menu & NSMenu popup validation
    const ctxMenu = new NSMenu('Context');
    const ctxItem = new NSMenuItem('Inspect', '');
    ctxMenu.addItem(ctxItem);
    assert('hostView.menu default is null', hostView.menu, null);
    hostView.menu = ctxMenu;
    assert('hostView.menu === ctxMenu', hostView.menu, ctxMenu);
    hostView.menu = null;
    assert('hostView.menu cleared to null', hostView.menu, null);
    assert(
      'hostView.menu rejects non-NSMenu',
      caught(() => { hostView.menu = /** @type {any} */ ({}); }) instanceof TypeError,
      true
    );
    assert(
      'NSMenu.popUpContextMenu rejects bad args',
      caught(() => NSMenu.popUpContextMenu(ctxMenu, /** @type {any} */ ({ withEvent: null, forView: hostView }))) instanceof TypeError,
      true
    );
    assert(
      'popUpMenuPositioningItem rejects bad location',
      caught(() => ctxMenu.popUpMenuPositioningItem(null, { atLocation: /** @type {any} */ (123), inView: hostView })) instanceof TypeError,
      true
    );

    // 4. NSWindow firstResponder & acceptsMouseMovedEvents
    assert('win.acceptsMouseMovedEvents default false', win.acceptsMouseMovedEvents, false);
    win.acceptsMouseMovedEvents = true;
    assert('win.acceptsMouseMovedEvents = true', win.acceptsMouseMovedEvents, true);
    win.acceptsMouseMovedEvents = false;

    assert('plain NSView keeps acceptsFirstResponder false', hostView.acceptsFirstResponder, false);
    assert('win.makeFirstResponder(plain NSView) returns true', win.makeFirstResponder(hostView), true);
    assert('win.firstResponder becomes hostView', win.firstResponder, hostView);

    const editable = new NSTextField();
    editable.frame = new CGRect(10, 140, 180, 24);
    editable.isEditable = true;
    content.addSubview(editable);
    assert('editable NSTextField acceptsFirstResponder', editable.acceptsFirstResponder, true);
    win.makeKeyAndOrderFront(null);
    assert('win.makeFirstResponder(editable) returns true', win.makeFirstResponder(editable), true);
    assert('win.firstResponder non-null while editing', win.firstResponder !== null, true);
    assert('win.makeFirstResponder(null) returns true', win.makeFirstResponder(null), true);
    assert(
      'win.makeFirstResponder rejects non-NSResponder',
      caught(() => win.makeFirstResponder(/** @type {any} */ ({}))) instanceof TypeError,
      true
    );

    // 5. NSGestureRecognizer family
    assert(
      'new NSGestureRecognizer() throws TypeError',
      caught(() => new /** @type {any} */ (NSGestureRecognizer)()) instanceof TypeError,
      true
    );

    const click = new NSClickGestureRecognizer();
    assert('click instanceof NSGestureRecognizer', click instanceof NSGestureRecognizer, true);
    assert('click.state initially possible', click.state, 'possible');
    assert('click.isEnabled default true', click.isEnabled, true);
    assert('click.view initially null', click.view, null);
    assert('click.numberOfClicksRequired default 1', click.numberOfClicksRequired, 1);
    click.numberOfClicksRequired = 2;
    assert('click.numberOfClicksRequired = 2', click.numberOfClicksRequired, 2);
    click.buttonMask = 2;
    assert('click.buttonMask = 2', click.buttonMask, 2);
    assert(
      'click.numberOfClicksRequired rejects <= 0',
      caught(() => { click.numberOfClicksRequired = 0; }) instanceof RangeError,
      true
    );
    click.delaysPrimaryMouseButtonEvents = false;
    assert('click.delaysPrimaryMouseButtonEvents = false', click.delaysPrimaryMouseButtonEvents, false);
    assert('click.locationInView returns CGPoint', click.locationInView(hostView) instanceof CGPoint, true);
    click.reset();

    const press = new NSPressGestureRecognizer();
    press.minimumPressDuration = 0.25;
    press.allowableMovement = 12;
    assert('press.minimumPressDuration', press.minimumPressDuration, 0.25);
    assert('press.allowableMovement', press.allowableMovement, 12);
    assert(
      'press.minimumPressDuration rejects < 0',
      caught(() => { press.minimumPressDuration = -1; }) instanceof RangeError,
      true
    );

    const pan = new NSPanGestureRecognizer();
    assert('pan.translationInView returns CGPoint', pan.translationInView(hostView) instanceof CGPoint, true);
    assert('pan.velocityInView returns CGPoint', pan.velocityInView(hostView) instanceof CGPoint, true);
    pan.setTranslation(new CGPoint(5, 6), { inView: hostView });

    const mag = new NSMagnificationGestureRecognizer();
    mag.magnification = 0.5;
    assert('mag.magnification', mag.magnification, 0.5);

    const rot = new NSRotationGestureRecognizer();
    rot.rotation = 0.25;
    assert('rot.rotation', rot.rotation, 0.25);
    assert('typeof rot.rotationInDegrees === number', typeof rot.rotationInDegrees, 'number');

    hostView.addGestureRecognizer(click);
    hostView.addGestureRecognizer(pan);
    assert('hostView.gestureRecognizers length after add', hostView.gestureRecognizers.length, 2);
    assert('click.view === hostView', click.view, hostView);
    hostView.removeGestureRecognizer(click);
    hostView.removeGestureRecognizer(pan);
    assert('hostView.gestureRecognizers length after remove', hostView.gestureRecognizers.length, 0);
    assert('click.view === null after remove', click.view, null);

    for (const type of /** @type {const} */ (['beforebegin', 'began', 'changed', 'ended', 'cancelled'])) {
      const fn = () => {};
      pan.addEventListener(type, fn);
      pan.removeEventListener(type, fn);
    }
    assert('NSGestureRecognizer custom event works', customEventWorks(click, 'custom:gesture'), 'once');
    assert('NSPanGestureRecognizerEvent exists', typeof NSPanGestureRecognizerEvent, 'function');
    assert('NSMagnificationGestureRecognizerEvent exists', typeof NSMagnificationGestureRecognizerEvent, 'function');
    assert('NSRotationGestureRecognizerEvent exists', typeof NSRotationGestureRecognizerEvent, 'function');

    // 6. OpenURLEvent & ApplicationReopenEvent
    const openEv = new OpenURLEvent('openurl', {
      url: 'myapp://open',
      urls: ['myapp://open', 'myapp://second'],
    });
    assert('OpenURLEvent.url', openEv.url, 'myapp://open');
    assert('OpenURLEvent.urls.length', openEv.urls.length, 2);

    const reopenEv = new ApplicationReopenEvent('applicationshouldhandlereopen', {
      hasVisibleWindows: false,
      cancelable: true,
    });
    assert('ApplicationReopenEvent.hasVisibleWindows', reopenEv.hasVisibleWindows, false);
    assert('ApplicationReopenEvent cancelable', reopenEv.cancelable, true);

    win.close();
  } catch (err) {
    assert('stepInputAndGestures unexpected failure: ' + (err instanceof Error ? err.message : String(err)), false, true);
  }
}
