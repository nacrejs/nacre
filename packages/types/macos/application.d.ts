// macOS Application class, application singleton, and NSApplication native host class.

type LayoutDirection = 'ltr' | 'rtl';

type NSApplicationActivationPolicy = 'regular' | 'accessory' | 'prohibited';

type ApplicationEventType =
  | 'applicationdidfinishlaunching'
  | 'applicationshouldterminate'
  | 'applicationshouldhandlereopen'
  | 'effectiveappearancechange'
  | 'beforeterminate'
  | 'active'
  | 'inactive'
  | 'localechange'
  | 'openurl'
  | 'error'
  | 'unhandledrejection'
  | 'rejectionhandled';

declare class OpenURLEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<OpenURLEvent, 'url' | 'urls'>>);
  readonly url: string;
  readonly urls: readonly string[];
}

declare class ApplicationReopenEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<ApplicationReopenEvent, 'hasVisibleWindows'>>);
  readonly hasVisibleWindows: boolean;
}

interface ApplicationEventMap {
  'applicationdidfinishlaunching': Event;
  /** Cancelable via `preventDefault()` (`applicationShouldTerminate:`). */
  'applicationshouldterminate': Event;
  /** Cancelable via `preventDefault()` (`applicationShouldHandleReopen:hasVisibleWindows:`). */
  'applicationshouldhandlereopen': ApplicationReopenEvent;
  'effectiveappearancechange': Event;
  'beforeterminate': Event;
  'active': Event;
  'inactive': Event;
  'localechange': Event;
  'openurl': OpenURLEvent;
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
  appearance: NSAppearance | null;
  readonly effectiveAppearance: NSAppearance;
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
  appearance: NSAppearance | null;
  readonly effectiveAppearance: NSAppearance;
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
