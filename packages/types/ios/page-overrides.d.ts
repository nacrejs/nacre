// Page override points: orientation and status bar; plus the scene's geometry, rotation and the
// current state of the status bar.
//
// In UIKit these can only be obtained by overriding in a UIViewController subclass. The runtime
// presets one subclass each for UIViewController, UINavigationController and UITabBarController:
// orientation and status bar are writable properties in JS (the runtime answers on the page's
// behalf when the system asks).

/** One interface orientation. */
type UIInterfaceOrientation = 'unknown' | 'portrait' | 'portraitUpsideDown' | 'landscapeLeft' | 'landscapeRight';

/**
 * A name in a set of orientations. `landscape`, `all` and `allButUpsideDown` are collective
 * names for several orientations; they are accepted when writing and read back split into
 * individual orientations.
 */
type UIInterfaceOrientationMaskName =
  | 'portrait'
  | 'portraitUpsideDown'
  | 'landscapeLeft'
  | 'landscapeRight'
  | 'landscape'
  | 'all'
  | 'allButUpsideDown';

/**
 * The status bar style: `'darkContent'` is black text, `'lightContent'` is white text, `'default'`
 * follows dark and light mode.
 */
type UIStatusBarStyle = 'default' | 'lightContent' | 'darkContent';

/**
 * The scene's `geometrychange` event. Dispatched synchronously: the listener runs inside the
 * rotation animation. Not cancelable.
 */
declare class UIWindowSceneGeometryChangeEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UIWindowSceneGeometryChangeEvent, 'previousInterfaceOrientation'>>);
  /**
   * The orientation before the change. Read the current orientation from `scene.effectiveGeometry`.
   */
  readonly previousInterfaceOrientation: UIInterfaceOrientation;
}

// Merged into the scene's event map
interface UIWindowSceneEventMap {
  'geometrychange': UIWindowSceneGeometryChangeEvent;
}

interface UIWindowScene {
  /** The scene's current geometry. Each read returns a new copy. */
  readonly effectiveGeometry: UIWindowSceneGeometry;
  /** How the status bar looks right now. */
  readonly statusBarManager: UIStatusBarManager;
  /**
   * Requests rotation to an orientation. Resolves immediately when already in one of the
   * preferred orientations; rejects when the system refuses (the orientation is not allowed);
   * otherwise resolves once the orientation has actually changed. Throws `TypeError` immediately
   * when the preferences have no orientation or the argument is not a preferences object.
   */
  requestGeometryUpdateWithPreferences(preferences: UIWindowSceneGeometryPreferencesIOS): Promise<void>;
}
