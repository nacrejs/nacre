// Local notifications (`application.notificationManager`) and system location
// (`application.locationManager`) bindings.

// ---- Notifications ----

/** How much a channel's notifications interrupt, Java's `IMPORTANCE_...` in lower case. */
type NotificationImportance = 'none' | 'min' | 'low' | 'default' | 'high';

/** How much shows on the lock screen: everything, only `publicVersion`, or nothing. */
type NotificationVisibility = 'public' | 'private' | 'secret';

interface NotificationChannelInit {
  /** Required, not empty. */
  id: string;
  /** What the user sees in Settings. Required, not empty. */
  name: string;
  /** Required. */
  importance: NotificationImportance;
  /** Defaults to `null`. */
  description?: string | null;
  /** Whether the launcher may show a dot on the App's icon. Defaults to `true`. */
  showBadge?: boolean;
  /** 32-bit ARGB color integer (e.g. `Color.RED`); `null` (default) disables the light. */
  lightColor?: number | null;
  /**
   * Milliseconds, off and on in turn. `null` (default) disables vibration, `[]` uses the system
   * default pattern. Negative values throw `RangeError`.
   */
  vibrationPattern?: Iterable<number> | null;
  /**
   * Sound URI; `null` for silence. Defaults to the system notification sound
   * (`'content://settings/system/notification_sound'`).
   */
  sound?: string | null;
}

/** A notification channel. Frozen; reads back what was written or configured by the user. */
declare class NotificationChannel {
  constructor(init: NotificationChannelInit);
  readonly id: string;
  readonly name: string;
  readonly importance: NotificationImportance;
  readonly description: string | null;
  readonly showBadge: boolean;
  readonly lightColor: number | null;
  readonly vibrationPattern: readonly number[] | null;
  readonly lockscreenVisibility: NotificationVisibility | null;
  readonly bypassDnd: boolean;
  readonly sound: string | null;
}

type ANotificationStyle =
  | { type: 'bigText'; bigText: string; bigContentTitle?: string | null; summaryText?: string | null }
  | { type: 'bigPicture'; bigPicture: Bitmap; bigContentTitle?: string | null; summaryText?: string | null }
  | { type: 'inbox'; lines: Iterable<string>; bigContentTitle?: string | null; summaryText?: string | null };

type ANotificationStyleValue =
  | { readonly type: 'bigText'; readonly bigText: string; readonly bigContentTitle: string | null; readonly summaryText: string | null }
  | { readonly type: 'bigPicture'; readonly bigPicture: Bitmap; readonly bigContentTitle: string | null; readonly summaryText: string | null }
  | { readonly type: 'inbox'; readonly lines: readonly string[]; readonly bigContentTitle: string | null; readonly summaryText: string | null };

interface ANotificationOptions {
  /** Destination channel id. Required, not empty. */
  channelId: string;
  contentTitle?: string | null;
  contentText?: string | null;
  subText?: string | null;
  smallIcon?: Bitmap | null;
  largeIcon?: Bitmap | null;
  autoCancel?: boolean;
  ongoing?: boolean;
  onlyAlertOnce?: boolean;
  when?: number | null;
  showWhen?: boolean;
  category?: string | null;
  /** 32-bit ARGB accent color integer (e.g. `Color.RED`). */
  color?: number | null;
  number?: number;
  visibility?: NotificationVisibility;
  publicVersion?: ANotification | null;
  timeoutAfter?: number | null;
  progress?: { max: number; progress?: number; indeterminate?: boolean } | null;
  style?: ANotificationStyle | null;
  actions?: Iterable<{ id: string; title: string }>;
  data?: unknown;
}

/** A frozen notification specification (`android.app.Notification`). */
declare class ANotification {
  constructor(options: ANotificationOptions);
  readonly channelId: string;
  readonly contentTitle: string | null;
  readonly contentText: string | null;
  readonly subText: string | null;
  readonly smallIcon: Bitmap | null;
  readonly largeIcon: Bitmap | null;
  readonly autoCancel: boolean;
  readonly ongoing: boolean;
  readonly onlyAlertOnce: boolean;
  readonly when: number | null;
  readonly showWhen: boolean;
  readonly category: string | null;
  readonly color: number | null;
  readonly number: number;
  readonly visibility: NotificationVisibility;
  readonly publicVersion: ANotification | null;
  readonly timeoutAfter: number | null;
  readonly progress: { readonly max: number; readonly progress: number; readonly indeterminate: boolean } | null;
  readonly style: ANotificationStyleValue | null;
  readonly actions: readonly { readonly id: string; readonly title: string }[];
  readonly data: unknown;
}

interface ActiveNotification {
  readonly id: number;
  readonly tag: string | null;
  readonly channelId: string;
  readonly postTime: number;
  readonly data: unknown;
}

interface NotificationEventInit extends EventInit {
  id: number;
  tag?: string | null;
  action?: string;
  data?: unknown;
  activity?: Activity | null;
}

declare class NotificationEvent extends Event {
  constructor(type: string, init: NotificationEventInit);
  readonly id: number;
  readonly tag: string | null;
  readonly action: string;
  readonly data: unknown;
  readonly activity: Activity | null;
}

interface ChannelBlockChangeEventInit extends EventInit {
  channelId: string;
  isBlocked?: boolean;
}

declare class ChannelBlockChangeEvent extends Event {
  constructor(type: string, init: ChannelBlockChangeEventInit);
  readonly channelId: string;
  readonly isBlocked: boolean;
}

interface NotificationManagerEventMap {
  'notificationsenabledchange': Event;
  'channelblockchange': ChannelBlockChangeEvent;
}

declare class NotificationManager extends EventTarget {
  private constructor();
  readonly areNotificationsEnabled: boolean;
  createNotificationChannel(channel: NotificationChannel): void;
  getNotificationChannel(id: string): NotificationChannel | null;
  readonly notificationChannels: readonly NotificationChannel[];
  deleteNotificationChannel(id: string): void;
  notify(id: number, notification: ANotification, options?: { tag?: string | null }): void;
  cancel(id: number, options?: { tag?: string | null }): void;
  cancelAll(): void;
  readonly activeNotifications: readonly ActiveNotification[];

  addEventListener<K extends keyof NotificationManagerEventMap>(
    type: K,
    callback: ((event: NotificationManagerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof NotificationManagerEventMap>(
    type: K,
    callback: ((event: NotificationManagerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

// ---- Location ----

type LocationQuality = 'highAccuracy' | 'balancedPowerAccuracy' | 'lowPower';

interface LocationPoint {
  latitude: number;
  longitude: number;
}

interface ALocationInit {
  provider?: string | null;
  latitude?: number;
  longitude?: number;
  time?: number;
  elapsedRealtime?: number | null;
  altitude?: number | null;
  accuracy?: number | null;
  verticalAccuracy?: number | null;
  bearing?: number | null;
  bearingAccuracy?: number | null;
  speed?: number | null;
  speedAccuracy?: number | null;
  elapsedRealtimeUncertainty?: number | null;
  mslAltitude?: number | null;
  mslAltitudeAccuracy?: number | null;
  isMock?: boolean;
}

interface LocationDistance {
  distance: number;
  initialBearing: number;
  finalBearing: number;
}

declare class ALocation {
  constructor(init?: ALocationInit);
  readonly provider: string | null;
  readonly latitude: number;
  readonly longitude: number;
  readonly time: number;
  readonly elapsedRealtime: number | null;
  readonly altitude: number | null;
  readonly accuracy: number | null;
  readonly verticalAccuracy: number | null;
  readonly bearing: number | null;
  readonly bearingAccuracy: number | null;
  readonly speed: number | null;
  readonly speedAccuracy: number | null;
  readonly elapsedRealtimeUncertainty: number | null;
  readonly mslAltitude?: number | null;
  readonly mslAltitudeAccuracy?: number | null;
  readonly isMock: boolean;
  distanceTo(dest: LocationPoint): number;
  bearingTo(dest: LocationPoint): number;
  static distanceBetween(start: LocationPoint, end: LocationPoint): LocationDistance;
}

interface LocationChangeEventInit extends EventInit {
  provider: string;
  locations?: Iterable<ALocation>;
}

declare class LocationChangeEvent extends Event {
  constructor(type: string, init: LocationChangeEventInit);
  readonly provider: string;
  readonly locations: readonly ALocation[];
}

interface LocationManagerEventMap {
  'locationchange': LocationChangeEvent;
  'locationenabledchange': Event;
  'providerschange': Event;
}

interface LocationUpdateRequest {
  interval: number;
  minUpdateDistance?: number;
  quality?: LocationQuality;
  minUpdateInterval?: number | null;
  maxUpdates?: number | null;
  duration?: number | null;
  maxUpdateDelay?: number;
}

declare class LocationManager extends EventTarget {
  private constructor();
  static readonly GPS_PROVIDER: string;
  static readonly NETWORK_PROVIDER: string;
  static readonly PASSIVE_PROVIDER: string;
  static readonly FUSED_PROVIDER?: string;
  readonly isLocationEnabled: boolean;
  getProviders(options?: { enabledOnly?: boolean }): readonly string[];
  hasProvider?(provider: string): boolean;
  isProviderEnabled(provider: string): boolean;
  getLastKnownLocation(provider: string): ALocation | null;
  getCurrentLocation(
    provider: string,
    options?: { signal?: AbortSignal; quality?: LocationQuality; duration?: number },
  ): Promise<ALocation | null>;
  requestLocationUpdates(provider: string, request: LocationUpdateRequest): void;
  removeUpdates(provider: string): void;

  addEventListener<K extends keyof LocationManagerEventMap>(
    type: K,
    callback: ((event: LocationManagerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof LocationManagerEventMap>(
    type: K,
    callback: ((event: LocationManagerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface ApplicationEventMap {
  'notificationclick': NotificationEvent;
  'notificationclose': NotificationEvent;
}

interface Application {
  readonly notificationManager: NotificationManager;
  readonly locationManager: LocationManager;
}
