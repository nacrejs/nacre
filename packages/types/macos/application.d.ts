// macOS Application class, application singleton, and NSApplication native host class.

type LayoutDirection = 'ltr' | 'rtl';

type NSApplicationActivationPolicy = 'regular' | 'accessory' | 'prohibited';

type ApplicationEventType =
  | 'applicationdidfinishlaunching'
  | 'applicationshouldterminate'
  | 'beforeterminate'
  | 'active'
  | 'inactive'
  | 'localechange'
  | 'error'
  | 'unhandledrejection'
  | 'rejectionhandled';

interface ApplicationEventMap {
  'applicationdidfinishlaunching': Event;
  /** Cancelable via `preventDefault()` (`applicationShouldTerminate:`). */
  'applicationshouldterminate': Event;
  'beforeterminate': Event;
  'active': Event;
  'inactive': Event;
  'localechange': Event;
  'error': ErrorEvent;
  'unhandledrejection': PromiseRejectionEvent;
  'rejectionhandled': PromiseRejectionEvent;
}

declare class NSApplication extends NSResponder {
  private constructor();
  static readonly sharedApplication: NSApplication;
  readonly windows: readonly NSWindow[];
  readonly keyWindow: NSWindow | null;
  readonly mainWindow: NSWindow | null;
  mainMenu: NSMenu | null;
  activationPolicy: NSApplicationActivationPolicy;
  terminatesAfterLastWindowClosed: boolean;
  activate(): void;
  hide(): void;
  unhide(): void;
  terminate(): void;
}

declare class Application extends EventTarget {
  readonly info: Readonly<Record<string, unknown>>;
  readonly bundleIdentifier: string;
  readonly version: string;
  readonly build: string;
  readonly isActive: boolean;
  readonly layoutDirection: LayoutDirection;
  activationPolicy: NSApplicationActivationPolicy;
  terminatesAfterLastWindowClosed: boolean;
  mainMenu: NSMenu | null;
  readonly windows: readonly NSWindow[];
  readonly keyWindow: NSWindow | null;
  readonly mainWindow: NSWindow | null;
  readonly fileSystem: FileSystem;
  readonly storage: NSUserDefaults;

  activate(): void;
  hide(): void;
  unhide(): void;
  terminate(): void;
  openURL(url: string): Promise<boolean>;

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

/** The singleton app instance. */
declare const application: Application;
