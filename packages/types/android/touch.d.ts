// Touch and gestures: the touch events on View (MotionEvent) and longclick; the touch states on
// View (enabled, clickable, pressed, haptic feedback…) and the perform… actions; GestureDetector,
// ScaleGestureDetector, VelocityTracker; an activity's gesture thresholds (ViewConfiguration).
//
// Touch events and detector callbacks are dispatched synchronously and are cancelable: calling
// `preventDefault()` suppresses the view's default touch handling (pressed state, `click`,
// `longclick`). A view that listens for a touch event, or has a recognizer with listeners attached,
// claims the gesture on touch down. Android does not bubble touches: once a child takes the
// gesture, its parent receives none.
//
// Recognizers are not fed events by JS: write `detector.view`, and while that view is attached the
// runtime feeds it the view's touches.
//
// Lengths are dp, velocities dp/s, angles degrees, and times use the same clock as
// `performance.now()` (milliseconds).

/** The kind of tool touching the screen, following MotionEvent's TOOL_TYPE_ constants. */
type ToolType = 'unknown' | 'finger' | 'stylus' | 'mouse' | 'eraser';

/**
 * When a `ViewGroup` intercepts touches from its children before they handle the gesture:
 * `'none'` only checks `touchintercept` listeners; `'always'` intercepts on touch down; `'vertical'`,
 * `'horizontal'` and `'drag'` intercept once movement crosses the activity's `touchSlop` unless a
 * descendant sets `disallowsParentIntercept`.
 */
type TouchIntercept = 'none' | 'always' | 'vertical' | 'horizontal' | 'drag';

/**
 * A vibration pattern for `view.performHapticFeedback()`, following HapticFeedbackConstants.
 * `noHaptics`, `toggleOn`, `toggleOff`, `gestureThresholdActivate`, `gestureThresholdDeactivate`,
 * `dragStart`, `segmentTick` and `segmentFrequentTick` exist from Android 14; on older systems they
 * throw a `TypeError`.
 */
type HapticFeedback =
  | 'noHaptics'
  | 'longPress'
  | 'virtualKey'
  | 'keyboardTap'
  | 'keyboardPress'
  | 'clockTick'
  | 'contextClick'
  | 'keyboardRelease'
  | 'virtualKeyRelease'
  | 'textHandleMove'
  | 'gestureStart'
  | 'gestureEnd'
  | 'confirm'
  | 'reject'
  | 'toggleOn'
  | 'toggleOff'
  | 'gestureThresholdActivate'
  | 'gestureThresholdDeactivate'
  | 'dragStart'
  | 'segmentTick'
  | 'segmentFrequentTick';

// ---- MotionEvent ----

/** Where a finger is and how it touches at one moment. Lengths in dp. */
interface MotionEventPointerCoords {
  /** Relative to the view, in dp. */
  readonly x: number;
  /** Relative to the view, in dp. */
  readonly y: number;
  /** How hard it presses: usually 0 to 1, possibly more. */
  readonly pressure: number;
  /** The contact area, normalized to 0–1 by the device. */
  readonly size: number;
  /** The long axis of the contact ellipse, in dp. */
  readonly touchMajor: number;
  /** The short axis of the contact ellipse, in dp. */
  readonly touchMinor: number;
  /** The long axis of the tool's ellipse, in dp. */
  readonly toolMajor: number;
  /** The short axis of the tool's ellipse, in dp. */
  readonly toolMinor: number;
  /** The ellipse's direction, in degrees (-180 to 180). */
  readonly orientation: number;
}

/** One finger (pointer) of a touch event. */
interface MotionEventPointer extends MotionEventPointerCoords {
  /** Stays the same for one finger from touch down to lift, 0 to 31. */
  readonly id: number;
  /** Relative to the screen, in dp. */
  readonly screenX: number;
  /** Relative to the screen, in dp. */
  readonly screenY: number;
  readonly toolType: ToolType;
}

/** An earlier sample batched into a `touchmove`: the fingers in the same order as `pointers`. */
interface MotionEventHistoricalSample {
  /** In the clock of `performance.now()`, milliseconds. */
  readonly eventTime: number;
  readonly pointers: readonly MotionEventPointerCoords[];
}

/**
 * A finger's position for `new MotionEvent()`. `x` and `y` are required; `pressure` defaults to
 * `1`, the rest to `0`.
 */
interface MotionEventPointerCoordsInit {
  x: number;
  y: number;
  pressure?: number;
  size?: number;
  touchMajor?: number;
  touchMinor?: number;
  toolMajor?: number;
  toolMinor?: number;
  orientation?: number;
}

interface MotionEventPointerInit extends MotionEventPointerCoordsInit {
  /** 0 to 31, no two the same. Defaults to the finger's index in `pointers`. */
  id?: number;
  screenX?: number;
  screenY?: number;
  /** Defaults to `'finger'`. */
  toolType?: ToolType;
}

interface MotionEventHistoricalSampleInit {
  eventTime: number;
  /** As many as the event's `pointers`. */
  pointers: readonly MotionEventPointerCoordsInit[];
}

interface MotionEventInit extends EventInit {
  pointers?: readonly MotionEventPointerInit[];
  actionIndex?: number | null;
  downTime?: number;
  eventTime?: number;
  history?: readonly MotionEventHistoricalSampleInit[];
}

/**
 * The event object of `touchstart`, `touchmove`, `touchend` and `touchcancel` on a view.
 * Dispatched synchronously and cancelable: calling `preventDefault()` suppresses the view's
 * default touch handling (pressed state, `click`, `longclick`). JS can also create one to feed a
 * `VelocityTracker`.
 *
 * ```js
 * view.addEventListener('touchmove', (e) => {
 *   const { x, y } = e.pointers[0];
 * });
 * ```
 */
declare class MotionEvent extends Event {
  constructor(type: string, init?: MotionEventInit);
  /** All fingers on the screen, frozen. Defaults to `[]`. */
  readonly pointers: readonly MotionEventPointer[];
  /**
   * The index in `pointers` of the finger that went down (`touchstart`) or up (`touchend`); `null`
   * for `touchmove` and `touchcancel`. Defaults to `null`.
   */
  readonly actionIndex: number | null;
  /** When the first finger went down, in the clock of `performance.now()` (ms). Defaults to `0`. */
  readonly downTime: number;
  /** When this event happened, in the clock of `performance.now()` (ms). Defaults to `0`. */
  readonly eventTime: number;
  /** The samples batched since the last event, oldest first, frozen. Defaults to `[]`. */
  readonly history: readonly MotionEventHistoricalSample[];
}

// ---- TouchInterceptEvent ----

interface TouchInterceptEventInit extends EventInit {
  motionEvent?: MotionEvent | null;
}

/**
 * Synchronous cancelable touch-interception check on a `ViewGroup`. Call `preventDefault()` to
 * intercept the ongoing gesture and cancel delivery to children.
 */
declare class TouchInterceptEvent extends Event {
  constructor(type: string, init?: TouchInterceptEventInit);
  /** The touch event being routed through the `ViewGroup`, or `null`. Defaults to `null`. */
  readonly motionEvent: MotionEvent | null;
}

// ---- Touch members on View ----

interface ViewEventMap {
  /** A finger went down on the view. */
  'touchstart': MotionEvent;
  /** A finger moved. */
  'touchmove': MotionEvent;
  /** A finger was lifted. */
  'touchend': MotionEvent;
  /** The gesture was taken away (a scrolling parent took it over, for example). */
  'touchcancel': MotionEvent;
  /** Long-pressed. No `click` follows when the finger is lifted. */
  'longclick': Event;
}

interface View {
  /** A disabled view receives no touches and no clicks. Defaults to `true`. */
  isEnabled: boolean;
  /**
   * Reads back the value written. The view is actually clickable when this is `true`, when it has a
   * `click` listener, or when it is a selectable `TextView`. Defaults to `false`.
   */
  isClickable: boolean;
  /**
   * Reads back the value written. The view is actually long-clickable when this is `true`, when it
   * has a `longclick` listener, or when it is a selectable `TextView`. Defaults to `false`.
   */
  isLongClickable: boolean;
  /**
   * Whether the system vibrates for this view (on a long press, for example). Defaults to `true`.
   */
  isHapticFeedbackEnabled: boolean;
  /** Whether a click plays the click sound. Defaults to `true`. */
  isSoundEffectsEnabled: boolean;
  /**
   * Keeps the parents from taking the gesture away (a scroll view scrolling, for example): declared
   * to them on touch down. Defaults to `false`.
   */
  disallowsParentIntercept: boolean;
  /**
   * Dynamically asks ancestors whether to stop intercepting the ongoing gesture. Throws an
   * `InvalidStateError` `DOMException` while free.
   */
  requestDisallowInterceptTouchEvent(disallow: boolean): void;
  /**
   * Whether the view is in the pressed state. The system also changes it (finger down, finger up):
   * while attached it reads the system's value. Defaults to `false`.
   */
  isPressed: boolean;
  /**
   * Acts as if the view was tapped. Returns `true` when there is a `click` listener; the `click`
   * event arrives on the next turn. Throws an `InvalidStateError` `DOMException` while free.
   */
  performClick(): boolean;
  /**
   * Acts as if the view was long-pressed. Returns `true` when there is a `longclick` listener.
   * Throws an `InvalidStateError` `DOMException` while free.
   */
  performLongClick(): boolean;
  /**
   * Vibrates once. Returns whether it vibrated: `false` when `isHapticFeedbackEnabled` is off and
   * `ignoreViewSetting` is not given. Throws an `InvalidStateError` `DOMException` while free.
   */
  performHapticFeedback(
    feedbackConstant: HapticFeedback,
    options?: {
      /** Vibrate even when `isHapticFeedbackEnabled` is off. */
      ignoreViewSetting?: boolean;
      /**
       * Vibrate even when the user turned haptics off. From Android 13 the system ignores it for
       * apps.
       */
      ignoreGlobalSetting?: boolean;
    },
  ): boolean;
}

// ---- Touch interception on ViewGroup ----

interface ViewGroupEventMap extends ViewEventMap {
  /**
   * Synchronous touch interception query before delivering touches to children. Call
   * `preventDefault()` to intercept the gesture.
   */
  'touchintercept': TouchInterceptEvent;
}

interface ViewGroup {
  /**
   * Declarative touch-interception rule for child gestures. Defaults to `'none'`.
   * Invalid strings log a warning and keep the previous value.
   */
  touchIntercept: TouchIntercept;

  addEventListener<K extends keyof ViewGroupEventMap>(
    type: K,
    callback: ((event: ViewGroupEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: names the runtime does not know are JS's own events, dispatched with `dispatchEvent`. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ViewGroupEventMap>(
    type: K,
    callback: ((event: ViewGroupEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface ScrollViewEventMap extends ViewEventMap {
  /**
   * Synchronous touch interception query before delivering touches to content. Call
   * `preventDefault()` to intercept the gesture.
   */
  'touchintercept': TouchInterceptEvent;
}

interface ScrollView {
  /** Declarative touch-interception rule for descendant gestures. Defaults to `'none'`. */
  touchIntercept: TouchIntercept;
  addEventListener<K extends keyof ScrollViewEventMap>(
    type: K,
    callback: ((event: ScrollViewEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ScrollViewEventMap>(
    type: K,
    callback: ((event: ScrollViewEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface HorizontalScrollView {
  /** Declarative touch-interception rule for descendant gestures. Defaults to `'none'`. */
  touchIntercept: TouchIntercept;
  addEventListener<K extends keyof ScrollViewEventMap>(
    type: K,
    callback: ((event: ScrollViewEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ScrollViewEventMap>(
    type: K,
    callback: ((event: ScrollViewEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface RecyclerView {
  /** Declarative touch-interception rule for descendant gestures. Defaults to `'none'`. */
  touchIntercept: TouchIntercept;
}

// ---- GestureDetector ----

interface GestureDetectorEventInit extends EventInit {
  motionEvent?: MotionEvent | null;
}

/** A gesture `GestureDetector` recognized, with the touch event at that moment. */
declare class GestureDetectorEvent extends Event {
  constructor(type: string, init?: GestureDetectorEventInit);
  /** The touch event at that moment. Defaults to `null`. */
  readonly motionEvent: MotionEvent | null;
}

interface GestureDetectorPanEventInit extends GestureDetectorEventInit {
  downEvent?: MotionEvent | null;
  deltaX?: number;
  deltaY?: number;
}

/** The event object of `pan` on a `GestureDetector`. */
declare class GestureDetectorPanEvent extends GestureDetectorEvent {
  constructor(type: string, init?: GestureDetectorPanEventInit);
  /** The touch event at touch down; `null` when the system does not have it. Defaults to `null`. */
  readonly downEvent: MotionEvent | null;
  /**
   * How far the finger moved since the last `pan`, in dp, positive to the right. Defaults to `0`.
   */
  readonly deltaX: number;
  /** How far the finger moved since the last `pan`, in dp, positive downward. Defaults to `0`. */
  readonly deltaY: number;
}

interface GestureDetectorFlingEventInit extends GestureDetectorEventInit {
  downEvent?: MotionEvent | null;
  velocityX?: number;
  velocityY?: number;
}

/** The event object of `fling` on a `GestureDetector`. */
declare class GestureDetectorFlingEvent extends GestureDetectorEvent {
  constructor(type: string, init?: GestureDetectorFlingEventInit);
  /** The touch event at touch down; `null` when the system does not have it. Defaults to `null`. */
  readonly downEvent: MotionEvent | null;
  /** The velocity at release, in dp/s, positive to the right. Defaults to `0`. */
  readonly velocityX: number;
  /** The velocity at release, in dp/s, positive downward. Defaults to `0`. */
  readonly velocityY: number;
}

/** The event object for each event name on a `GestureDetector`. */
interface GestureDetectorEventMap {
  /** A finger went down. */
  'down': GestureDetectorEvent;
  /** Held still briefly after going down (`ViewConfiguration.tapTimeout`): show a pressed look. */
  'showpress': GestureDetectorEvent;
  /** Lifted after a tap. */
  'singletapup': GestureDetectorEvent;
  /** The finger is dragging. */
  'pan': GestureDetectorPanEvent;
  /** Lifted while moving fast. */
  'fling': GestureDetectorFlingEvent;
  /** Held still long enough (only while `isLongpressEnabled` is `true`). */
  'longpress': GestureDetectorEvent;
  /** A tap that no second tap followed within `ViewConfiguration.doubleTapTimeout`. */
  'singletapconfirmed': GestureDetectorEvent;
  /** The second tap of a double tap went down. */
  'doubletap': GestureDetectorEvent;
  /** Every touch event of the second tap (down, moves, up); `motionEvent.type` says which. */
  'doubletapevent': GestureDetectorEvent;
}

/**
 * Recognizes taps, double taps, long presses, drags and flings on a view.
 *
 * ```js
 * const detector = new GestureDetector();
 * detector.view = card;
 * detector.addEventListener('doubletap', () => { … });
 * ```
 */
declare class GestureDetector extends EventTarget {
  /** Takes no arguments. */
  constructor();
  /**
   * The view whose touches it recognizes; `null` for none. A view can have several recognizers;
   * writing another view moves this one over. Defaults to `null`.
   */
  view: View | null;
  /** Whether holding still counts as a long press. Defaults to `true`. */
  isLongpressEnabled: boolean;

  addEventListener<K extends keyof GestureDetectorEventMap>(
    type: K,
    callback: ((event: GestureDetectorEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof GestureDetectorEventMap>(
    type: K,
    callback: ((event: GestureDetectorEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

// ---- ScaleGestureDetector ----

interface ScaleGestureEventInit extends EventInit {
  focusX?: number;
  focusY?: number;
  scaleFactor?: number;
  currentSpan?: number;
  currentSpanX?: number;
  currentSpanY?: number;
  previousSpan?: number;
  previousSpanX?: number;
  previousSpanY?: number;
  timeDelta?: number;
  eventTime?: number;
}

/**
 * The event object of `scalebegin`, `scale` and `scaleend`: the recognizer's numbers at that
 * moment.
 */
declare class ScaleGestureEvent extends Event {
  constructor(type: string, init?: ScaleGestureEventInit);
  /** The center of the gesture, relative to the view, in dp. Defaults to `0`. */
  readonly focusX: number;
  /** The center of the gesture, relative to the view, in dp. Defaults to `0`. */
  readonly focusY: number;
  /** How much it scaled since the last event: above 1 is larger. Defaults to `1`. */
  readonly scaleFactor: number;
  /** The distance between the fingers now, in dp. Defaults to `0`. */
  readonly currentSpan: number;
  /** Its horizontal part, in dp. Defaults to `0`. */
  readonly currentSpanX: number;
  /** Its vertical part, in dp. Defaults to `0`. */
  readonly currentSpanY: number;
  /** The distance between the fingers at the last event, in dp. Defaults to `0`. */
  readonly previousSpan: number;
  /** Its horizontal part, in dp. Defaults to `0`. */
  readonly previousSpanX: number;
  /** Its vertical part, in dp. Defaults to `0`. */
  readonly previousSpanY: number;
  /** Milliseconds since the last event. Defaults to `0`. */
  readonly timeDelta: number;
  /** In the clock of `performance.now()` (ms). Defaults to `0`. */
  readonly eventTime: number;
}

/** The event object for each event name on a `ScaleGestureDetector`. */
interface ScaleGestureDetectorEventMap {
  /** Scaling started. */
  'scalebegin': ScaleGestureEvent;
  /** The fingers moved while scaling. */
  'scale': ScaleGestureEvent;
  /** Scaling ended. */
  'scaleend': ScaleGestureEvent;
}

/** Recognizes pinching (and the one-finger quick scale) on a view. */
declare class ScaleGestureDetector extends EventTarget {
  /** Takes no arguments. */
  constructor();
  /**
   * The view whose touches it recognizes; `null` for none. Writing another view moves this one
   * over. Defaults to `null`.
   */
  view: View | null;
  /** Whether it is scaling now. `null` while `view` is `null` or not attached. */
  readonly isInProgress: boolean | null;
  /** Double-tap, then hold the second tap and drag up or down to scale. Defaults to `true`. */
  isQuickScaleEnabled: boolean;
  /** Drag with the stylus button held to scale. Defaults to `true`. */
  isStylusScaleEnabled: boolean;

  addEventListener<K extends keyof ScaleGestureDetectorEventMap>(
    type: K,
    callback: ((event: ScaleGestureDetectorEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ScaleGestureDetectorEventMap>(
    type: K,
    callback: ((event: ScaleGestureDetectorEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

// ---- VelocityTracker ----

/**
 * Works out how fast a finger moves from the touch events it is given.
 *
 * ```js
 * const tracker = new VelocityTracker();
 * view.addEventListener('touchmove', (e) => tracker.addMovement(e));
 * view.addEventListener('touchend', (e) => {
 *   tracker.addMovement(e);
 *   const v = tracker.getVelocity();
 * });
 * ```
 */
declare class VelocityTracker {
  constructor();
  /**
   * Records one touch event (received in a listener, or created by JS). A `touchstart` clears what
   * was recorded before. Throws a `TypeError` when the event is not a touch event or has no
   * pointers, and a `RangeError` when `actionIndex` or a pointer id is out of range.
   */
  addMovement(event: MotionEvent): void;
  /**
   * A finger's current velocity, in dp/s, frozen. `null` when that finger has no data (nothing
   * recorded yet, or after `clear()`).
   */
  getVelocity(options?: {
    /** Which finger, 0 to 31. Omitted, the tracker's current finger. */
    pointerId?: number;
    /** A cap on the result, in dp/s. */
    maxVelocity?: number;
  }): { readonly x: number; readonly y: number } | null;
  /** Forgets everything recorded. */
  clear(): void;
}

// ---- ViewConfiguration ----

/**
 * An activity's gesture thresholds, from `activity.viewConfiguration`. A snapshot: each read gives
 * a new, frozen one. The time limits are static, and each read asks the system.
 */
declare class ViewConfiguration {
  private constructor();
  /** How far a finger moves before it counts as a drag, in dp. */
  readonly touchSlop: number;
  /** How far apart two taps can be and still be a double tap, in dp. */
  readonly doubleTapSlop: number;
  /** How far a finger moves before it counts as paging, in dp. */
  readonly pagingTouchSlop: number;
  /** How far outside a window a touch must be to count as outside it, in dp. */
  readonly windowTouchSlop: number;
  /** How far a hovering pointer moves before it counts as moving, in dp. */
  readonly hoverSlop: number;
  /** The smallest finger span that counts as scaling, in dp. */
  readonly minimumScalingSpan: number;
  /** The slowest release that counts as a fling, in dp/s. */
  readonly minimumFlingVelocity: number;
  /** The fastest a fling can be, in dp/s. */
  readonly maximumFlingVelocity: number;
  /** How much to multiply the thresholds by when a gesture is ambiguous (1 or more). */
  readonly ambiguousGestureMultiplier: number;
  /** How long a finger stays down before it is a press rather than a tap, in ms. */
  static readonly tapTimeout: number;
  /** The longest gap between two taps of a double tap, in ms. */
  static readonly doubleTapTimeout: number;
  /** How long a finger stays down before it is a long press, in ms. The user can change it. */
  static readonly longPressTimeout: number;
  /** How long to wait to tell a jump tap from a tap, in ms. */
  static readonly jumpTapTimeout: number;
  /** How long the pressed state shows after a tap, in ms. */
  static readonly pressedStateDuration: number;
}

interface Activity {
  /**
   * The gesture thresholds at this activity's density. Each read gives a new snapshot; after the
   * activity is destroyed, the values at the moment it was destroyed.
   */
  readonly viewConfiguration: ViewConfiguration;
}
