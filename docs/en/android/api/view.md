---
type: reference
native: android.view.View
---

# `View`

**`View`** is the base class for all UI elements on screen: a rectangular region using native physical pixels (`px`) for bounds, sizing, and padding, with support for backgrounds, transforms, focus, accessibility, and touch/click events.

All views ([`ViewGroup`](view-group.md), [`LinearLayout`](linear-layout.md), [`FrameLayout`](frame-layout.md), [`ConstraintLayout`](constraint-layout.md), [`ScrollView`](scroll-view.md), [`TextView`](text-view.md), [`EditText`](edit-text.md), [`ImageView`](image-view.md), [`RecyclerView`](recycler-view.md), [`WebView`](web-view.md), etc.) inherit from `View`.

**Inheritance**: [`EventTarget`](event-target.md) → `View`

See [Placing views on screen](../guides/views.md) for building view trees and attaching them to an activity.

## Constructor

```js
new View(activity)
```

- `activity`: [`Activity`](activity.md). Required; passing anything else or omitting it throws a `TypeError`.

## Static methods

| Method | Description |
| --- | --- |
| `generateViewId()` | Generates a positive, process-unique integer view ID, commonly used for [`ConstraintLayout`](constraint-layout.md) constraints |

## Instance properties

All lengths, positions, sizes, and padding values are in native physical pixels (`px`); use `activity.density` if you want to scale by display density.

Identity, geometry, and layout:

| Property | Description |
| --- | --- |
| `id` | Integer view ID used with `View.generateViewId()` and `ConstraintLayout.getViewById()` |
| `parent` <small>read-only</small> | Parent [`View`](view.md), or `null` when detached or when the parent is not a `View` |
| `layoutParams` | [`LayoutParams`](layout-params.md) (or subclass) instance used by the parent container, or `null` |
| `width` <small>read-only</small> | Laid-out width in `px` |
| `height` <small>read-only</small> | Laid-out height in `px` |
| `measuredWidth` <small>read-only</small> | Most recently measured width in `px` |
| `measuredHeight` <small>read-only</small> | Most recently measured height in `px` |
| `left` | Left coordinate relative to the parent view (`px`) |
| `top` | Top coordinate relative to the parent view (`px`) |
| `right` | Right coordinate relative to the parent view (`px`) |
| `bottom` | Bottom coordinate relative to the parent view (`px`) |
| `minimumWidth` | Minimum width (`px`) |
| `minimumHeight` | Minimum height (`px`) |
| `paddingLeft` <small>read-only</small> | Left padding (`px`), set via `setPadding()` |
| `paddingTop` <small>read-only</small> | Top padding (`px`), set via `setPadding()` |
| `paddingRight` <small>read-only</small> | Right padding (`px`), set via `setPadding()` |
| `paddingBottom` <small>read-only</small> | Bottom padding (`px`), set via `setPadding()` |
| `rootWindowInsets` <small>read-only</small> | Current [`WindowInsets`](window-insets.md) from the root view, or `null` before attachment |

Appearance and transforms:

| Property | Description |
| --- | --- |
| `visibility` | Visibility state: `'visible'`, `'invisible'`, or `'gone'` |
| `alpha` | Opacity from `0` to `1` |
| `elevation` | Elevation depth (`px`) |
| `clipToOutline` | Whether content is clipped to the view's outline |
| `background` | Background [`Drawable`](drawable.md), or `null` |
| `foreground` | Foreground [`Drawable`](drawable.md), or `null` |
| `backgroundTintList` | Background tint [`ColorStateList`](color-state-list.md), or `null` |
| `foregroundTintList` | Foreground tint [`ColorStateList`](color-state-list.md), or `null` |
| `translationX` | Horizontal translation offset (`px`) |
| `translationY` | Vertical translation offset (`px`) |
| `scaleX` | Horizontal scale factor |
| `scaleY` | Vertical scale factor |
| `rotation` | 2D rotation in degrees |
| `pivotX` | X coordinate of the transform pivot (`px`) |
| `pivotY` | Y coordinate of the transform pivot (`px`) |
| `textAlignment` | Text alignment mode: `'inherit'`, `'gravity'`, `'textStart'`, `'textEnd'`, `'center'`, `'viewStart'`, `'viewEnd'` |

Interaction, focus, and scrolling:

| Property | Description |
| --- | --- |
| `isEnabled` | Whether the view is enabled to receive touch and click input |
| `isClickable` | Whether the view reacts to clicks |
| `isLongClickable` | Whether the view reacts to long clicks |
| `isFocusable` <small>read-only</small> | Whether the view can take focus, set via `setFocusable()` |
| `isFocusableInTouchMode` | Whether the view can take focus in touch mode |
| `isFocused` <small>read-only</small> | Whether the view currently holds focus |
| `isPressed` | Whether the view is currently in pressed state |
| `isSelected` | Whether the view is currently selected |
| `isHapticFeedbackEnabled` | Whether haptic feedback is enabled on this view |
| `scrollX` | Horizontal scroll offset (`px`) |
| `scrollY` | Vertical scroll offset (`px`) |
| `overScrollMode` | Overscroll behavior: `'always'`, `'ifContentScrolls'`, or `'never'` |
| `isNestedScrollingEnabled` | Whether nested scrolling is enabled |

Screen, autofill, content receiving, and accessibility:

| Property | Description |
| --- | --- |
| `keepScreenOn` | Keeps the screen awake while this view is visible |
| `autofillHints` | Autofill hint array |
| `importantForAutofill` | Autofill importance mode |
| `receiveContentMimeTypes` | Accepted MIME types for drag/paste content (Android 12+) |
| `contentDescription` | Accessibility description string, or `null` |
| `stateDescription` | Accessibility state description string, or `null` |
| `tooltipText` | Tooltip text shown on long press/hover, or `null` |
| `accessibilityPaneTitle` | Accessibility pane title, or `null` |
| `isAccessibilityHeading` | Marks the view as an accessibility heading |
| `isScreenReaderFocusable` | Whether screen readers focus this view as a single unit |
| `accessibilityLiveRegion` | Accessibility live region announcement mode |
| `accessibilityDataSensitive` | Accessibility data sensitivity (Android 14+) |
| `labelFor` | Target `View` labeled by this view, or `null` |
| `accessibilityTraversalBefore` | Focus traversal ordering: before the specified `View` |
| `accessibilityTraversalAfter` | Focus traversal ordering: after the specified `View` |
| `importantForAccessibility` | Importance for accessibility services |
| `accessibilityRole` | Accessibility role, or `null` |
| `accessibilityChecked` | Accessibility checked state: `boolean \| 'partial' \| null` |
| `accessibilityActions` | Registered accessibility actions |
| `accessibilityRoleDescription` | Custom role description string, or `null` |
| `accessibilityRangeInfo` | Accessibility range information, or `null` |
| `accessibilityExpanded` | Accessibility expanded state (Android 16+) |
| `accessibilityCollectionInfo` | Accessibility collection container info, or `null` |
| `accessibilityCollectionItemInfo` | Accessibility collection item info, or `null` |
| `isAccessibilityFocused` <small>read-only</small> | Whether the view currently has accessibility focus |

## Instance methods

Inherits `addEventListener()`, `removeEventListener()`, and `dispatchEvent()` from [`EventTarget`](event-target.md).

Layout, drawing, and padding:

| Method | Description |
| --- | --- |
| `setPadding(left, top, right, bottom)` | Sets all four padding values in `px` |
| `setBackgroundColor(color)` | Sets the background color from a 32-bit ARGB integer |
| `measure(widthMeasureSpec, heightMeasureSpec)` | Measures the view using [`ViewMeasureSpec`](view-measure-spec.md) specs and updates `measuredWidth` / `measuredHeight` |
| `getLocationInWindow()` | Returns `[x, y]` window-relative coordinates in `px` |
| `invalidate()` | Schedules a redraw of this view |
| `requestLayout()` | Schedules a measure and layout pass |
| `bringToFront()` | Moves this view to the front of its parent's drawing order |
| `requestApplyInsets()` | Requests a fresh window insets dispatch (`insetschange`) |

Interaction, focus, and haptics:

| Method | Description |
| --- | --- |
| `hasOnClickListeners()` | Returns whether any click listener is attached |
| `hasOnLongClickListeners()` | Returns whether any long-click listener is attached |
| `performClick()` | Programmatically triggers a click (returns `true` if handled) |
| `performLongClick()` | Programmatically triggers a long click |
| `setFocusable(focusable)` | Sets whether this view can take focus |
| `requestFocus()` | Requests input focus; returns `true` if granted |
| `clearFocus()` | Clears input focus from this view |
| `findFocus()` | Finds the currently focused `View` in this subtree |
| `requestDisallowInterceptTouchEvent(disallow)` | Asks ancestors not to intercept touches during the active gesture |
| `performHapticFeedback(feedback, options?)` | Triggers haptic feedback and returns whether it succeeded |

Scrolling and animation:

| Method | Description |
| --- | --- |
| `scrollTo(x, y)` | Immediately scrolls content to `(x, y)` in `px` |
| `scrollBy(dx, dy)` | Scrolls content by `(dx, dy)` in `px` relative to current scroll position |
| `animate(to, options?)` | Animates view properties and returns `Promise<boolean>` |

Accessibility and content receiving:

| Method | Description |
| --- | --- |
| `performAccessibilityAction(action, arguments?)` | Performs the specified accessibility action |
| `performReceiveContent(options)` | Dispatches received content handling (Android 12+) |

## Events

| Event | Event class | When dispatched |
| --- | --- | --- |
| `click` | [`Event`](event.md) | Dispatched **asynchronously** on the next main-loop turn when clicked |
| `longclick` | [`Event`](event.md) | Dispatched **synchronously** on long press; call `preventDefault()` to consume |
| `touchstart` | [`MotionEvent`](motion-event.md) | Dispatched **synchronously** on pointer down; call `preventDefault()` to consume |
| `touchmove` | [`MotionEvent`](motion-event.md) | Dispatched **synchronously** on pointer move; cancelable via `preventDefault()` |
| `touchend` | [`MotionEvent`](motion-event.md) | Dispatched **synchronously** on pointer up; cancelable via `preventDefault()` |
| `touchcancel` | [`MotionEvent`](motion-event.md) | Dispatched **synchronously** when touch is canceled; cancelable via `preventDefault()` |
| `focus` | [`Event`](event.md) | Dispatched asynchronously when the view gains focus |
| `blur` | [`Event`](event.md) | Dispatched asynchronously when the view loses focus |
| `layout` | [`Event`](event.md) | Dispatched **synchronously** after layout bounds change (not cancelable) |
| `scroll` | [`ScrollEvent`](scroll-event.md) | Dispatched **synchronously** when scroll position changes (not cancelable) |
| `insetschange` | `WindowInsetsEvent` | Dispatched when window insets are applied, carrying `event.insets` ([`WindowInsets`](window-insets.md)) |
| `receivecontent` | [`ReceiveContentEvent`](receive-content-event.md) | Dispatched when pasted or dropped content arrives |
| `accessibilityaction` | [`AccessibilityActionEvent`](accessibility-action-event.md) | Dispatched when an accessibility service performs an action |
| `accessibilityfocus` | [`Event`](event.md) | Dispatched when accessibility focus enters the view |
| `accessibilityblur` | [`Event`](event.md) | Dispatched when accessibility focus leaves the view |

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';

  const box = new View(activity);
  box.background = new ColorDrawable(0xff1e88e5 | 0);
  box.isClickable = true;
  box.addEventListener('click', () => {
    box.alpha = box.alpha < 1 ? 1 : 0.5;
  });

  root.addView(box, new LinearLayoutParams(240, 240));
  activity.setContentView(root);
});
```

## Corresponding Android API

`android.view.View`. All coordinates, dimensions, and padding values map directly to native `px` without implicit density scaling; constructors require an `Activity`.

## See also

- [`ViewGroup`](view-group.md)
- [`LayoutParams`](layout-params.md)
- [`ScrollEvent`](scroll-event.md)
- [`MotionEvent`](motion-event.md)
- [Placing views on screen](../guides/views.md)
