// Android Application declarations, lifecycle/back/trimmemory/openurl events, and Activity
// host extensions merged onto the generated Activity class in view.d.ts.

interface ActivityEventInit extends EventInit {
  /** Required. */
  activity: Activity;
}

declare class ActivityEvent extends Event {
  constructor(type: string, init: ActivityEventInit);
  readonly activity: Activity;
}

interface OpenURLEventInit extends EventInit {
  url?: string;
  /** Required. */
  activity: Activity;
}

declare class OpenURLEvent extends Event {
  constructor(type: string, init: OpenURLEventInit);
  readonly url: string;
  readonly activity: Activity;
}

type TrimMemoryLevel =
  | 'runningModerate'
  | 'runningLow'
  | 'runningCritical'
  | 'uiHidden'
  | 'background'
  | 'moderate'
  | 'complete';

interface TrimMemoryEventInit extends EventInit {
  level: TrimMemoryLevel;
}

declare class TrimMemoryEvent extends Event {
  constructor(type: string, init: TrimMemoryEventInit);
  readonly level: TrimMemoryLevel;
}

interface BackEventInit extends EventInit {
  progress?: number;
  /** Native physical pixels (px), or null when triggered without touch. */
  touchX?: number | null;
  /** Native physical pixels (px), or null when triggered without touch. */
  touchY?: number | null;
  swipeEdge?: 'left' | 'right' | 'none';
}

declare class BackEvent extends Event {
  constructor(type: string, init?: BackEventInit);
  readonly progress: number;
  /** Native physical pixels (px), or null when triggered without touch. */
  readonly touchX: number | null;
  /** Native physical pixels (px), or null when triggered without touch. */
  readonly touchY: number | null;
  readonly swipeEdge: 'left' | 'right' | 'none';
}

interface Configuration {
  readonly orientation: 'portrait' | 'landscape' | null;
  readonly screenWidthDp: number | null;
  readonly screenHeightDp: number | null;
  readonly smallestScreenWidthDp: number | null;
  readonly density: number | null;
  readonly fontScale: number;
  readonly isNightModeActive: boolean;
  readonly locales: readonly string[];
  readonly layoutDirection: 'ltr' | 'rtl';
}

type LifecycleState = 'initialized' | 'created' | 'started' | 'resumed' | 'destroyed';

interface ActivityEventMap {
  'start': Event;
  'resume': Event;
  'pause': Event;
  'stop': Event;
  'back': Event;
  'backstart': BackEvent;
  'backprogress': BackEvent;
  'backcancel': Event;
  'configurationchange': Event;
}

interface Activity {
  readonly lifecycleState: LifecycleState;
  readonly configuration: Configuration;
  handlesBack: boolean;
}

interface ApplicationEventMap {
  'activitycreate': ActivityEvent;
  'activitydestroy': ActivityEvent;
  'openurl': OpenURLEvent;
  'trimmemory': TrimMemoryEvent;
  'foreground': Event;
  'background': Event;
  'error': ErrorEvent;
  'unhandledrejection': PromiseRejectionEvent;
  'rejectionhandled': PromiseRejectionEvent;
}

declare class Application extends EventTarget {
  private constructor();
  readonly activities: readonly Activity[];
  readonly packageName: string;
  readonly versionName: string | null;
  readonly versionCode: number;
  readonly isForeground: boolean;
  readonly biometricManager: BiometricManager;
  openURL(url: string): Promise<boolean>;
  openSettings(): Promise<boolean>;

  addEventListener<K extends keyof ApplicationEventMap>(
    type: K,
    callback: ((event: ApplicationEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ApplicationEventMap>(
    type: K,
    callback: ((event: ApplicationEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

declare const application: Application;
