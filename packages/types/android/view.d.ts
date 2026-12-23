// The foundations of views: Activity, View, ViewGroup, LinearLayout, TextView, and the window
// insets an activity reports (WindowInsets, Insets).
//
// A view starts out **free**: `new` takes no arguments, there is no native object, and it belongs to
// no activity. It is **attached** once it is put into an activity's tree (by writing
// `activity.contentView`, or by adding it to an attached parent); only then is the native object
// created. Taken out again, it is free again. State (text, padding…) is kept in JS and can be
// written while free; layout values (sizes and positions the system works out) are `null` while
// free; actions throw an `InvalidStateError` `DOMException` while free.
//
// Lengths are dp (fractions allowed), times are milliseconds, angles are degrees.
//
// The other groups add their members to these classes in their own files (appearance.d.ts adds
// background to View, text.d.ts adds the text styling to TextView…), the same way the runtime adds
// them in its own built-in scripts.

// ---- Window insets ----

/** How much of each edge something takes up, in dp. A snapshot: the fields are read-only. */
declare class Insets {
  private constructor();
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * What takes up the window's edges (safe area), per kind, following Android's WindowInsets.Type. A
 * snapshot from the system: each read of `activity.windowInsets` gives a new one.
 */
declare class WindowInsets {
  private constructor();
  /** The status bar, navigation bar and caption bar together. */
  readonly systemBars: Insets;
  readonly statusBars: Insets;
  readonly navigationBars: Insets;
  /** The display cutout (the camera hole or notch). */
  readonly displayCutout: Insets;
  /** The software keyboard. All zero while it is hidden. */
  readonly ime: Insets;
  /** Where the system takes swipes for its own gestures (back, home). */
  readonly systemGestures: Insets;
  /** Where the system bars can be tapped. */
  readonly tappableElement: Insets;
  /**
   * Whether this kind of window (status bar, keyboard…) was showing when the snapshot was taken,
   * whether or not it overlaps the activity. `'systemBars'` is `true` only when all the bars are
   * showing.
   */
  isVisible(
    type: 'systemBars' | 'statusBars' | 'navigationBars' | 'displayCutout' | 'ime' | 'systemGestures' | 'tappableElement',
  ): boolean;
}

// ---- Activity ----

/** The event object for each event name on an activity. */
interface ActivityEventMap {
  /** The window insets changed; read `activity.windowInsets` again. */
  'windowinsetschange': Event;
}

/**
 * One of the app's activities: a window the system creates. JS cannot `new` it; it comes from
 * `application`'s `activitycreate` event, and `application.activities` lists the ones that exist.
 *
 * ```js
 * application.addEventListener('activitycreate', (e) => {
 *   const root = new LinearLayout();
 *   root.orientation = 'vertical';
 *   e.activity.contentView = root;
 * });
 * ```
 */
declare class Activity extends EventTarget {
  private constructor();
  /**
   * What takes up the window's edges. `null` before the window is attached to the screen (in
   * `activitycreate`) and after the activity is destroyed. Changes come with `windowinsetschange`.
   */
  readonly windowInsets: WindowInsets | null;
  /**
   * The activity's content. Writing a view attaches its whole tree to this activity (moving it if
   * it was elsewhere) and takes the previous content out; writing `null` takes the content out.
   * After the activity is destroyed it reads `null`; writing a view throws an `InvalidStateError`
   * `DOMException`, and writing `null` does nothing.
   */
  contentView: View | null;

  addEventListener<K extends keyof ActivityEventMap>(
    type: K,
    callback: ((event: ActivityEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: names the runtime does not know are JS's own events, dispatched with `dispatchEvent`. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ActivityEventMap>(
    type: K,
    callback: ((event: ActivityEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

// ---- View ----

/** The event object for each event name on a view. */
interface ViewEventMap {
  /** Tapped (or activated with the keyboard or a screen reader). */
  'click': Event;
}

/**
 * The base class of everything on screen.
 *
 * ```js
 * const box = new View();
 * box.paddingStart = 16;
 * ```
 */
declare class View extends EventTarget {
  /** Takes no arguments. The view starts out free. */
  constructor();
  /** The activity whose tree it is attached to; `null` while free. */
  readonly activity: Activity | null;
  /**
   * The parent view: a `ViewGroup`, or the scroll view whose content this view is. `null` for an
   * activity's `contentView` and for a view with no parent.
   */
  readonly parent: View | null;
  /** Padding on the top, in dp. Defaults to `0`. */
  paddingTop: number;
  /** Padding on the bottom, in dp. Defaults to `0`. */
  paddingBottom: number;
  /** Padding on the start side (the left in left-to-right layouts), in dp. Defaults to `0`. */
  paddingStart: number;
  /** Padding on the end side (the right in left-to-right layouts), in dp. Defaults to `0`. */
  paddingEnd: number;

  addEventListener<K extends keyof ViewEventMap>(
    type: K,
    callback: ((event: ViewEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: names the runtime does not know are JS's own events, dispatched with `dispatchEvent`. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ViewEventMap>(
    type: K,
    callback: ((event: ViewEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/**
 * A view that holds any number of child views. Abstract: create one of its subclasses
 * (`LinearLayout`, `FrameLayout`, `ConstraintLayout`). A JS class extending `ViewGroup` directly
 * cannot be constructed either.
 */
declare abstract class ViewGroup extends View {
  /**
   * The children, frozen. Each read gives the same array while the children are unchanged, and a
   * new one after they change.
   */
  readonly children: readonly View[];
  /**
   * Adds a child. `index` is its position after adding; omitted, it goes at the end. A view that
   * already has a parent (or is an activity's content) is moved over.
   *
   * Throws a `HierarchyRequestError` `DOMException` when the child is this view or one of its
   * ancestors, and a `RangeError` when `index` is out of range.
   */
  addView(child: View, options?: { index?: number }): void;
  /** Removes a child. Throws a `NotFoundError` `DOMException` when it is not a child of this view. */
  removeView(child: View): void;
  /** Removes all children. */
  removeAllViews(): void;
}

/** Lays its children out in one row or one column. */
declare class LinearLayout extends ViewGroup {
  constructor();
  /** Row or column. Defaults to `'horizontal'`. */
  orientation: Orientation;
}

/** `LinearLayout.orientation`. */
type Orientation = 'horizontal' | 'vertical';

/** Shows text (plain string or rich text `SpannableStringBuilder`). */
declare class TextView extends View {
  constructor();
  /** The text. Accepts a plain string or a `SpannableStringBuilder`. Defaults to `''`. */
  text: string | SpannableStringBuilder;
}
