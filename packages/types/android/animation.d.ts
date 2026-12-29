// Animation: interpolators, Animator/ValueAnimator/ObjectAnimator, View.animate(),
// requestAnimationFrame/cancelAnimationFrame, and application.animatorDurationScale.

type RepeatMode = 'restart' | 'reverse';

declare abstract class BaseInterpolator {
  getInterpolation(input: number): number;
}

declare class LinearInterpolator extends BaseInterpolator {
  constructor();
}

declare class AccelerateInterpolator extends BaseInterpolator {
  constructor(options?: { factor?: number });
}

declare class DecelerateInterpolator extends BaseInterpolator {
  constructor(options?: { factor?: number });
}

declare class AccelerateDecelerateInterpolator extends BaseInterpolator {
  constructor();
}

declare class AnticipateInterpolator extends BaseInterpolator {
  constructor(options?: { tension?: number });
}

declare class OvershootInterpolator extends BaseInterpolator {
  constructor(options?: { tension?: number });
}

declare class AnticipateOvershootInterpolator extends BaseInterpolator {
  constructor(options?: { tension?: number; extraTension?: number });
}

declare class BounceInterpolator extends BaseInterpolator {
  constructor();
}

declare class CycleInterpolator extends BaseInterpolator {
  constructor(cycles: number);
}

declare class PathInterpolator extends BaseInterpolator {
  constructor(options: { x1: number; y1: number; x2: number; y2: number });
}

interface AnimatorEventMap {
  'start': Event;
  'end': Event;
  'cancel': Event;
  'repeat': Event;
  'pause': Event;
  'resume': Event;
  'update': Event;
}

declare abstract class Animator extends EventTarget {
  start(): void;
  cancel(): void;
  end(): void;
  pause(): void;
  resume(): void;
  readonly isRunning: boolean;
  readonly isStarted: boolean;
  readonly isPaused: boolean;
  abstract duration: number;
  abstract startDelay: number;
  abstract interpolator: BaseInterpolator | null;

  addEventListener<K extends keyof AnimatorEventMap>(
    type: K,
    callback: ((event: AnimatorEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof AnimatorEventMap>(
    type: K,
    callback: ((event: AnimatorEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface ValueAnimatorOptions {
  values: readonly number[] | readonly string[];
  duration?: number;
  startDelay?: number;
  repeatCount?: number;
  repeatMode?: RepeatMode;
  interpolator?: BaseInterpolator | null;
}

declare class ValueAnimator extends Animator {
  constructor(options: ValueAnimatorOptions);
  duration: number;
  startDelay: number;
  repeatCount: number;
  repeatMode: RepeatMode;
  interpolator: BaseInterpolator | null;
  get values(): readonly (number | string)[];
  set values(value: readonly number[] | readonly string[]);
  currentPlayTime: number;
  readonly animatedValue: number | string | null;
  readonly animatedFraction: number;
  reverse(): void;
}

type AnimatablePropertyName =
  | 'alpha'
  | 'translationX'
  | 'translationY'
  | 'translationZ'
  | 'scaleX'
  | 'scaleY'
  | 'rotation'
  | 'rotationX'
  | 'rotationY'
  | 'elevation'
  | 'scrollX'
  | 'scrollY';

interface ObjectAnimatorOptions {
  target: View;
  propertyName: AnimatablePropertyName;
  values: readonly number[];
  duration?: number;
  startDelay?: number;
  repeatCount?: number;
  repeatMode?: RepeatMode;
  interpolator?: BaseInterpolator | null;
  autoCancel?: boolean;
}

declare class ObjectAnimator extends ValueAnimator {
  constructor(options: ObjectAnimatorOptions);
  target: View;
  propertyName: AnimatablePropertyName;
  get values(): readonly number[];
  set values(value: readonly number[]);
  autoCancel: boolean;
}

interface ViewAnimateValues {
  alpha?: number;
  elevation?: number;
  translationX?: number;
  translationY?: number;
  translationZ?: number;
  scaleX?: number;
  scaleY?: number;
  rotation?: number;
  rotationX?: number;
  rotationY?: number;
}

interface ViewAnimateOptions {
  duration?: number;
  delay?: number;
  interpolator?: BaseInterpolator | null;
  signal?: AbortSignal;
}

interface View {
  animate(to: ViewAnimateValues, options?: ViewAnimateOptions): Promise<boolean>;
}

declare function requestAnimationFrame(callback: (time: number) => void): number;
declare function cancelAnimationFrame(handle: number): void;

interface ApplicationEventMap {
  'animatordurationscalechange': Event;
}

interface Application {
  readonly animatorDurationScale: number;
}
