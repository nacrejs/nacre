// Android Touch, MotionEvent, haptic feedback, and touch interception declarations.
// All coordinates are in native physical pixels (px).

type ToolType = 'unknown' | 'finger' | 'stylus' | 'mouse' | 'eraser';

type TouchIntercept = 'none' | 'always' | 'vertical' | 'horizontal' | 'drag';

type HapticFeedback =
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
  | 'noHaptics'
  | 'toggleOn'
  | 'toggleOff'
  | 'gestureThresholdActivate'
  | 'gestureThresholdDeactivate'
  | 'dragStart'
  | 'segmentTick'
  | 'segmentFrequentTick';

interface HapticFeedbackOptions {
  ignoreViewSetting?: boolean;
  ignoreGlobalSetting?: boolean;
}

interface MotionEventPointerCoords {
  readonly x: number;
  readonly y: number;
  readonly pressure: number;
  readonly size: number;
  readonly touchMajor: number;
  readonly touchMinor: number;
  readonly toolMajor: number;
  readonly toolMinor: number;
  readonly orientation: number;
}

interface MotionEventPointer extends MotionEventPointerCoords {
  readonly id: number;
  readonly screenX: number;
  readonly screenY: number;
  readonly toolType: ToolType;
}

interface MotionEventHistoricalSample {
  readonly eventTime: number;
  readonly pointers: readonly MotionEventPointerCoords[];
}

interface MotionEventPointerCoordsInit {
  x?: number;
  y?: number;
  pressure?: number;
  size?: number;
  touchMajor?: number;
  touchMinor?: number;
  toolMajor?: number;
  toolMinor?: number;
  orientation?: number;
}

interface MotionEventPointerInit extends MotionEventPointerCoordsInit {
  id?: number;
  screenX?: number;
  screenY?: number;
  toolType?: ToolType;
}

interface MotionEventHistoricalSampleInit {
  eventTime?: number;
  pointers: readonly MotionEventPointerCoordsInit[];
}

interface MotionEventInit extends EventInit {
  pointers?: readonly MotionEventPointerInit[];
  actionIndex?: number | null;
  downTime?: number;
  eventTime?: number;
  history?: readonly MotionEventHistoricalSampleInit[];
}

declare class MotionEvent extends Event {
  constructor(type: string, init?: MotionEventInit);
  readonly pointers: readonly MotionEventPointer[];
  readonly actionIndex: number | null;
  readonly downTime: number;
  readonly eventTime: number;
  readonly history: readonly MotionEventHistoricalSample[];
}

interface TouchInterceptEventInit extends EventInit {
  motionEvent?: MotionEvent | null;
}

declare class TouchInterceptEvent extends Event {
  constructor(type: string, init?: TouchInterceptEventInit);
  readonly motionEvent: MotionEvent | null;
}

interface View {
  requestDisallowInterceptTouchEvent(disallow: boolean): void;
  performHapticFeedback(feedback: HapticFeedback, options?: HapticFeedbackOptions): boolean;
}

interface ViewGroup {
  touchIntercept: TouchIntercept;
}
