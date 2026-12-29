// Device services: Build, SharedPreferences (storage), ClipboardManager, Toast, and Permissions.

// ---------- Build ----------

type BackportedFixStatus = 'unknown' | 'fixed' | 'notApplicable' | 'notFixed';

interface BuildPartition {
  readonly name: string;
  readonly fingerprint: string;
  readonly buildTimeMillis: number;
}

interface BuildVersion {
  readonly BASE_OS: string;
  readonly CODENAME: string;
  readonly INCREMENTAL: string;
  readonly PREVIEW_SDK_INT: number;
  readonly RELEASE: string;
  readonly RELEASE_OR_CODENAME: string;
  readonly SDK_INT: number;
  readonly SECURITY_PATCH: string;
  readonly MEDIA_PERFORMANCE_CLASS?: number;
  readonly RELEASE_OR_PREVIEW_DISPLAY?: string;
  readonly SDK_INT_FULL?: number;
}

declare class Build {
  private constructor();
  static readonly BOARD: string;
  static readonly BOOTLOADER: string;
  static readonly BRAND: string;
  static readonly DEVICE: string;
  static readonly DISPLAY: string;
  static readonly FINGERPRINT: string;
  static readonly HARDWARE: string;
  static readonly HOST: string;
  static readonly ID: string;
  static readonly MANUFACTURER: string;
  static readonly MODEL: string;
  static readonly PRODUCT: string;
  static readonly SUPPORTED_ABIS: readonly string[];
  static readonly SUPPORTED_32_BIT_ABIS: readonly string[];
  static readonly SUPPORTED_64_BIT_ABIS: readonly string[];
  static readonly TAGS: string;
  static readonly TIME: number;
  static readonly TYPE: string;
  static readonly UNKNOWN: string;
  static readonly USER: string;
  static readonly ODM_SKU?: string;
  static readonly SKU?: string;
  static readonly SOC_MANUFACTURER?: string;
  static readonly SOC_MODEL?: string;
  static readonly STRONGBOX_MANUFACTURER?: string;
  static readonly STRONGBOX_MODEL?: string;
  static readonly VERSION: BuildVersion;
  static readonly fingerprintedPartitions: readonly BuildPartition[];
  static readonly radioVersion: string | null;
  static readonly getBackportedFixStatus?: (id: number) => BackportedFixStatus;
}

// ---------- SharedPreferences ----------

type StorageValue =
  | string
  | number
  | boolean
  | readonly StorageValue[]
  | { readonly [key: string]: StorageValue };

interface SharedPreferencesChangeEventInit extends EventInit {
  key?: string | null;
}

declare class SharedPreferencesChangeEvent extends Event {
  constructor(type: string, init?: SharedPreferencesChangeEventInit);
  readonly key: string | null;
}

interface SharedPreferencesEventMap {
  'change': SharedPreferencesChangeEvent;
}

declare class SharedPreferences extends EventTarget {
  private constructor();
  get(key: string): StorageValue | null;
  set(key: string, value: StorageValue | null): void;
  remove(key: string): void;
  has(key: string): boolean;
  keys(): string[];
  clear(): void;

  addEventListener<K extends keyof SharedPreferencesEventMap>(
    type: K,
    callback: ((event: SharedPreferencesEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof SharedPreferencesEventMap>(
    type: K,
    callback: ((event: SharedPreferencesEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

// ---------- ClipboardManager ----------

interface ClipDataItem {
  readonly text: string | null;
  readonly htmlText: string | null;
  readonly uri: string | null;
}

interface ClipDataInit {
  label?: string | null;
  items: readonly { text?: string | null; htmlText?: string | null; uri?: string | null }[];
  isSensitive?: boolean;
}

declare class ClipDescription {
  private constructor();
  readonly label: string | null;
  readonly mimeTypes: readonly string[];
  readonly timestamp: number | null;
  readonly isStyledText: boolean | null;
  readonly isSensitive: boolean;
  readonly isRemoteDevice: boolean;
}

declare class ClipData {
  constructor(init: ClipDataInit);
  readonly description: ClipDescription;
  readonly items: readonly ClipDataItem[];
}

interface ClipboardManagerEventMap {
  'primaryclipchange': Event;
}

declare class ClipboardManager extends EventTarget {
  private constructor();
  get primaryClip(): ClipData | null;
  set primaryClip(value: ClipData | null | undefined);
  readonly primaryClipDescription: ClipDescription | null;

  addEventListener<K extends keyof ClipboardManagerEventMap>(
    type: K,
    callback: ((event: ClipboardManagerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ClipboardManagerEventMap>(
    type: K,
    callback: ((event: ClipboardManagerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

// ---------- Toast ----------

type ToastDuration = 'short' | 'long';

interface ToastOptions {
  text: string;
  duration?: ToastDuration;
}

interface ToastEventMap {
  'show': Event;
  'close': Event;
}

declare class Toast extends EventTarget {
  constructor(options: ToastOptions);
  text: string;
  duration: ToastDuration;
  show(): void;
  cancel(): void;

  addEventListener<K extends keyof ToastEventMap>(
    type: K,
    callback: ((event: ToastEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ToastEventMap>(
    type: K,
    callback: ((event: ToastEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

// ---------- Permissions ----------

type PermissionResult = 'granted' | 'denied';

interface Activity {
  readonly hasWindowFocus: boolean;
  finish(): void;
  requestPermissions(permissions: Iterable<string>): Promise<Record<string, PermissionResult>>;
  shouldShowRequestPermissionRationale(permission: string): boolean;
}

interface Application {
  readonly storage: SharedPreferences;
  readonly clipboardManager: ClipboardManager;
  checkSelfPermission(permission: string): PermissionResult;
}
