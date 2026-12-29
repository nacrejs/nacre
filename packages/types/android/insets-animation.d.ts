// WindowInsetsAnimation callbacks as events on Activity, plus Activity.softInputAdjust.

type SoftInputAdjustMode = 'unspecified' | 'resize' | 'pan' | 'nothing';

declare class WindowInsetsAnimation {
  private constructor();
  readonly typeMask: number;
  readonly durationMillis: number;
  /** Native physical pixels (`px`), or `null` before `windowinsetsanimationstart`. */
  readonly lowerBound: Insets | null;
  /** Native physical pixels (`px`), or `null` before `windowinsetsanimationstart`. */
  readonly upperBound: Insets | null;
  readonly fraction: number;
  readonly interpolatedFraction: number;
  readonly alpha: number;
}

interface WindowInsetsAnimationEventInit extends EventInit {
  animation?: WindowInsetsAnimation | null;
}

declare class WindowInsetsAnimationEvent extends Event {
  constructor(type: string, init?: WindowInsetsAnimationEventInit);
  readonly animation: WindowInsetsAnimation | null;
}

interface WindowInsetsAnimationProgressEventInit extends EventInit {
  windowInsets?: WindowInsets | null;
  animations?: readonly WindowInsetsAnimation[];
}

declare class WindowInsetsAnimationProgressEvent extends Event {
  constructor(type: string, init?: WindowInsetsAnimationProgressEventInit);
  readonly windowInsets: WindowInsets | null;
  readonly animations: readonly WindowInsetsAnimation[];
}

interface ActivityEventMap {
  'windowinsetsanimationprepare': WindowInsetsAnimationEvent;
  'windowinsetsanimationstart': WindowInsetsAnimationEvent;
  'windowinsetsanimationprogress': WindowInsetsAnimationProgressEvent;
  'windowinsetsanimationend': WindowInsetsAnimationEvent;
}

interface Activity {
  softInputAdjust: SoftInputAdjustMode;
}
