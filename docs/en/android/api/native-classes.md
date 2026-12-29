---
type: concept
---

# Native classes

**Native classes** expose Android system classes directly to V8: views (`View`, `TextView`), layout containers (`LinearLayout`, `FrameLayout`), layout parameters (`LayoutParams`, `LinearLayoutParams`), activities (`Activity`), system services, and drawing primitives. They are attached to the global object with names matching their Android Java classes.

This page covers the rules shared by all native classes: construction and lifecycle, class and member naming, view trees and layout parameters, non-constructible and abstract classes, and subclassing. See individual class pages for class-specific members.

## Class and member names

**Class names generally match the Java class name without the package.** `android.widget.TextView` is `TextView` in JS; `android.graphics.drawable.GradientDrawable` is `GradientDrawable`.

**Classes that collide with JS or Web names are prefixed with `A`.** For example, `android.graphics.ImageDecoder` is [`AImageDecoder`](a-image-decoder.md), `android.location.Location` is [`ALocation`](a-location.md), and `android.app.Notification` is [`ANotification`](a-notification.md).

**Top-level `LayoutParams` classes.** Nested Java classes such as `ViewGroup.LayoutParams`, `ViewGroup.MarginLayoutParams`, `LinearLayout.LayoutParams`, `FrameLayout.LayoutParams`, and `ConstraintLayout.LayoutParams` are exposed as top-level globals: `LayoutParams`, `MarginLayoutParams`, `LinearLayoutParams`, `FrameLayoutParams`, and `ConstraintLayoutParams`.

**Properties and methods map directly to the underlying class.** Java getter/setter pairs become properties (such as `text`, `visibility`, `isClickable`, `paddingTop`), while methods keep their native names and overloads (such as `setPadding(left, top, right, bottom)`, `addView(child)` / `addView(child, index)` / `addView(child, params)`).

## Views require an `Activity` to construct

All [`View`](view.md) concrete subclasses (`View`, `TextView`, `LinearLayout`, `FrameLayout`, `ImageView`, `EditText`, `ScrollView`, `WebView`, etc.) **require an [`Activity`](activity.md) argument** in their constructor:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout(activity);
  const label = new TextView(activity);
  label.text = 'Hello';
  root.addView(label);
  activity.setContentView(root);
});
```

- Omitting the argument or passing anything other than an `Activity` (such as `new View()` or `new View(123)`) throws `TypeError`.
- Each view wraps an actual Android `View` instance upon construction, with its lifecycle owned by that `Activity`.
- Attach the root view to the window with `activity.setContentView(root)`.

## View tree and `LayoutParams`

Parent-child relationships are managed by the underlying [`ViewGroup`](view-group.md):

- `addView(child)`, `addView(child, index)`, `addView(child, params)`, `addView(child, index, params)`: add a child view.
- `childCount` and `getChildAt(index)`: read child count and retrieve a child at an index.
- `removeView(view)` and `removeAllViews()`: remove child views.
- `view.layoutParams`: read or write the view's layout parameters (`LayoutParams`, `MarginLayoutParams`, `LinearLayoutParams`, `FrameLayoutParams`, `ConstraintLayoutParams`). Reading returns the exact subclass instance.

```js
const lp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT, 1);
lp.setMargins(16, 8, 16, 8);
child.layoutParams = lp;
```

- `LayoutParams.MATCH_PARENT` (`-1`) and `LayoutParams.WRAP_CONTENT` (`-2`) are static constants on `LayoutParams`.
- All pixel dimensions and margins use [native physical pixels (`px`)](units.md).

## Defaults are Android defaults

Newly constructed views use Android's native default attributes and behaviors without Material theme styling or CSS defaults. Refer to each class's documentation or Android documentation for default values.

## Non-constructible and abstract classes

Calling `new` throws `TypeError` for two kinds of native classes:

- **System-created or factory-obtained classes** (private constructor): [`Application`](application.md) (use global `application`), [`Activity`](activity.md) (from `activitycreate` or `application.activities`), [`WindowInsets`](window-insets.md), [`WindowInsetsController`](window-insets-controller.md), [`WindowInsetsAnimation`](window-insets-animation.md), [`WindowInsetsType`](window-insets-type.md), [`Insets`](insets.md), [`ConnectivityManager`](connectivity-manager.md), [`Network`](network.md), [`NetworkCapabilities`](network-capabilities.md), [`Choreographer`](choreographer.md), and similar classes.
- **Abstract base classes**: [`ViewGroup`](view-group.md), [`Drawable`](drawable.md), [`Animator`](animator.md), [`BaseInterpolator`](base-interpolator.md). Construct their concrete subclasses instead (`LinearLayout`, `FrameLayout`, `ColorDrawable`, `ValueAnimator`, etc.).

## Subclassing and custom data

- The same underlying native object always maps to the same JS wrapper object and can be compared with `===` (for example, `root.getChildAt(0) === label`).
- You can subclass concrete native classes in JS (passing `super(activity)`), but Android only sees the nearest native superclass and does not call overridden native methods such as `onDraw`. System callbacks are always delivered as `EventTarget` events.
- Native wrappers with no remaining JS references and no attachment to a live view tree are garbage collected automatically.

## Comparison with Android native APIs

| Java | JS |
| --- | --- |
| `new TextView(activity)` | `new TextView(activity)` |
| `tv.setText("Hi")` / `tv.getText()` | `tv.text = 'Hi'` / `tv.text` |
| `v.setEnabled(false)` / `v.isEnabled()` | `v.isEnabled = false` / `v.isEnabled` |
| `layout.setOrientation(LinearLayout.VERTICAL)` | `layout.orientation = 'vertical'` |
| `new LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT)` | `new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT)` |
| `parent.addView(child, 0)` | `parent.addView(child, 0)` |
| `parent.getChildAt(0)` / `getChildCount()` | `parent.getChildAt(0)` / `parent.childCount` |
| `activity.setContentView(root)` | `activity.setContentView(root)` |
| `android.graphics.ImageDecoder` | `AImageDecoder` |

## See also

- [How the runtime works](how-it-works.md): activity lifecycles, events, errors, and conversions
- [Units](units.md): native pixels `px` and `activity.density`
- [Enums](enums.md): string enums and flag constants
- [`View`](view.md): base class for all views
- [Placing views on screen](../guides/views.md)
