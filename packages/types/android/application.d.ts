// application on Android: the Application class, the app-level events, and the activity's
// lifecycle, back key and configuration.
//
// The runtime lives and dies with the app's process, while activities come and go: the runtime is
// created when the process starts and runs main.js, before any activity exists. Build the UI in
// `activitycreate`, not at the top level of main.js. When the last activity closes the runtime
// keeps running; opening the app again from the launcher gives a new activity in the same process,
// and main.js does not run again.
//
// The rest of the upper layer that both platforms share (the Web standards, native modules,
// console…) is in ../nacre.d.ts; application.nativeModules is declared there and merged into this
// class.

// ---- Events ----

interface ActivityEventInit extends EventInit {
  /** Required. */
  activity: Activity;
}

/** The event object of `activitycreate` and `activitydestroy`. */
declare class ActivityEvent extends Event {
  constructor(type: string, init: ActivityEventInit);
  readonly activity: Activity;
}

interface OpenURLEventInit extends EventInit {
  url?: string;
  /** Required. */
  activity: Activity;
}

/**
 * The app was opened by a link (a custom scheme or an app link). Listen for `openurl` on
 * application.
 */
declare class OpenURLEvent extends Event {
  constructor(type: string, init: OpenURLEventInit);
  /** The address the system gave, unchanged. Use `new URL(e.url)` to take it apart. */
  readonly url: string;
  /** The activity that received the link. */
  readonly activity: Activity;
}

/**
 * How short memory is, following ComponentCallbacks2's TRIM_MEMORY_ constants without the prefix.
 * Levels a newer system adds are reported as the band they fall into.
 */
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

/** The system asks the app to give memory back. Listen for `trimmemory` on application. */
declare class TrimMemoryEvent extends Event {
  constructor(type: string, init: TrimMemoryEventInit);
  readonly level: TrimMemoryLevel;
}

interface BackEventInit extends EventInit {
  progress?: number;
  touchX?: number | null;
  touchY?: number | null;
  swipeEdge?: 'left' | 'right' | 'none';
}

/** The predictive back gesture: `backstart` and `backprogress` on an activity. */
declare class BackEvent extends Event {
  constructor(type: string, init?: BackEventInit);
  /** How far the gesture has gone, 0 to 1. */
  readonly progress: number;
  /** The finger's position in the window, in dp. `null` when there is no finger (the back key). */
  readonly touchX: number | null;
  /** The finger's position in the window, in dp. `null` when there is no finger (the back key). */
  readonly touchY: number | null;
  /** Which edge the gesture came in from; `'none'` when there is no edge (the back key). */
  readonly swipeEdge: 'left' | 'right' | 'none';
}

// ---- Configuration ----

/**
 * The activity's configuration: screen orientation and size, density, font scale, dark mode,
 * locales. A snapshot: each read of `activity.configuration` gives a new one.
 */
declare class Configuration {
  private constructor();
  /** `null` when the system does not say. */
  readonly orientation: 'portrait' | 'landscape' | null;
  /** The width available to the activity, in dp. `null` when the system does not say. */
  readonly screenWidth: number | null;
  /** The height available to the activity, in dp. `null` when the system does not say. */
  readonly screenHeight: number | null;
  /** The smaller of the two in either orientation, in dp. `null` when the system does not say. */
  readonly smallestScreenWidth: number | null;
  /** Pixels per dp. `null` when the system does not say. */
  readonly density: number | null;
  /** The user's font size setting; 1 is the default. */
  readonly fontScale: number;
  readonly isNightModeActive: boolean;
  /** The user's languages, as BCP 47 tags, most preferred first. Frozen. */
  readonly locales: readonly string[];
  readonly layoutDirection: 'ltr' | 'rtl';
}

/** The lifecycle state of an activity, AndroidX's Lifecycle.State in lowercase. */
type LifecycleState = 'initialized' | 'created' | 'started' | 'resumed' | 'destroyed';

interface ActivityEventMap {
  /** Became visible. */
  'start': Event;
  /** Came to the front and takes input. */
  'resume': Event;
  /** Left the front. */
  'pause': Event;
  /** No longer visible. */
  'stop': Event;
  /** The back key or gesture was completed (only while `handlesBack` is `true`). */
  'back': Event;
  /** The back gesture started (only while `handlesBack` is `true`). */
  'backstart': BackEvent;
  /** The back gesture moved (only while `handlesBack` is `true`). */
  'backprogress': BackEvent;
  /** The back gesture was cancelled (only while `handlesBack` is `true`). */
  'backcancel': Event;
  /** The configuration changed; read `activity.configuration` again. */
  'configurationchange': Event;
}

interface Activity {
  /** Only the system changes it; changes come with `start`, `resume`, `pause` and `stop`. */
  readonly lifecycleState: LifecycleState;
  /** After the activity is destroyed, the configuration at the moment it was destroyed. */
  readonly configuration: Configuration;
  /**
   * Whether JS handles the back key and gesture (the `back…` events) instead of the system. The
   * system needs to know before the gesture starts, so set it in advance. Defaults to `false`.
   */
  handlesBack: boolean;
}

// ---- application ----

/** The event object for each event name on application. */
interface ApplicationEventMap {
  /** An activity was created (after its onCreate, before its first frame). */
  'activitycreate': ActivityEvent;
  /** An activity is being destroyed; it and its content can still be used in the listener. */
  'activitydestroy': ActivityEvent;
  /** The app was opened by a link. */
  'openurl': OpenURLEvent;
  /** The system asks the app to give memory back. */
  'trimmemory': TrimMemoryEvent;
  /** At least one activity came to the foreground (after none were visible). */
  'foreground': Event;
  /** Every activity left the foreground (ignoring configuration-change recreations). */
  'background': Event;
  /** An uncaught exception. `preventDefault()` suppresses the default log. */
  'error': ErrorEvent;
  /** An unhandled Promise rejection. `preventDefault()` suppresses the default log. */
  'unhandledrejection': PromiseRejectionEvent;
  /** A rejection already reported with unhandledrejection got a handler later. */
  'rejectionhandled': PromiseRejectionEvent;
}

/**
 * The app. There is only one instance, the global `application`.
 *
 * Not called window: the activities are the windows.
 */
declare class Application extends EventTarget {
  private constructor();
  /** The activities that exist now, frozen; possibly none. */
  readonly activities: readonly Activity[];
  /** Does not change while the app runs. */
  readonly packageName: string;
  /** `null` when the package has none. */
  readonly versionName: string | null;
  readonly versionCode: number;
  /** Whether at least one app activity is currently in the foreground. Changes come with `foreground` and `background`. */
  readonly isForeground: boolean;
  /**
   * Hands a URL to the system to open. Fulfills with `false` when no app can handle it; does not
   * reject for that. Works with no activity.
   */
  openURL(url: string): Promise<boolean>;
  /**
   * Opens the system's app details settings page for this app. Fulfills with `false` if it could
   * not be opened. Works with no activity.
   */
  openSettings(): Promise<boolean>;

  addEventListener<K extends keyof ApplicationEventMap>(
    type: K,
    callback: ((event: ApplicationEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: `dispatchEvent` is public API, so JS can dispatch its own events. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ApplicationEventMap>(
    type: K,
    callback: ((event: ApplicationEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/** The app's single instance. */
declare const application: Application;
