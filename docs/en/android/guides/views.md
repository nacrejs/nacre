# Placing views on screen

This guide shows how to put views on screen: creating views with an `Activity`, assembling a view tree, attaching it with `activity.setContentView()`, configuring padding in native pixels (`px`), controlling visibility, removing children, and reading laid-out bounds after `layout`. It uses [`View`](../api/view.md), [`ViewGroup`](../api/view-group.md), [`LayoutParams`](../api/layout-params.md), and [`Activity`](../api/activity.md).

All coordinates, dimensions, margins, and padding values are in **native physical pixels (`px`)**. Use `activity.density` if you want to convert from density-independent values manually.

## Recommended practices

- **Build the UI inside `activitycreate`.** When `main.js` runs at startup there is no activity yet; wait for `activitycreate` on [`application`](../api/application.md) and pass `e.activity` to constructors.
- **Pass `activity` to every view constructor.** For example `new View(activity)`, `new LinearLayout(activity)`, and `new TextView(activity)`; omitting it or passing another value throws `TypeError`.
- **Use [`LayoutParams`](../api/layout-params.md) subclasses for child sizing and spacing.** Build the tree first, then call `activity.setContentView(root)`.
- **Hide temporarily with `visibility`, and detach permanently with `removeView()`.**
- **Wait for the synchronous `layout` event before reading bounds.** Before attachment and the first layout pass, `width` and `height` are `0`.

## A first example

Starting from a blank app: a title at the top, a blue square below it, and clickable text to toggle the square's visibility, adjusting top/bottom padding from window insets.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const toPx = (v) => Math.round(v * activity.density);

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  root.setPadding(toPx(16), 0, toPx(16), 0);

  const title = new TextView(activity);
  title.text = 'My Views';
  title.setTextSize(0, toPx(24));

  const box = new View(activity);
  box.background = new ColorDrawable(0xff1e88e5 | 0);
  const boxLp = new LinearLayoutParams(toPx(120), toPx(120));
  boxLp.setMargins(0, toPx(16), 0, 0);

  const toggle = new TextView(activity);
  toggle.text = 'Hide Box';
  toggle.setPadding(0, toPx(12), 0, toPx(12));
  toggle.isClickable = true;
  toggle.addEventListener('click', () => {
    const hidden = box.visibility === 'gone';
    box.visibility = hidden ? 'visible' : 'gone';
    toggle.text = hidden ? 'Hide Box' : 'Show Box';
  });

  root.addView(title);
  root.addView(box, boxLp);
  root.addView(toggle);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(toPx(16), bars.top, toPx(16), bars.bottom);
  });

  activity.setContentView(root);
});
```

**Effect**

- Below the status bar is the title, followed by a blue square and clickable toggle text.
- Tapping the toggle sets `box.visibility` to `'gone'`, collapsing its space; tapping again restores `'visible'`.

## Creating a view

Every view constructor requires `Activity` as its first argument:

```js
const card = new View(activity);
card.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, 160);
card.background = new ColorDrawable(0xfff5f5f5 | 0);
console.log(card instanceof EventTarget, card.width, card.height);
```

- Omitting `activity` (`new View()`) or passing the wrong type (`new View(123)`) throws `TypeError`.
- The abstract base class [`ViewGroup`](../api/view-group.md) cannot be constructed directly (`new ViewGroup(activity)` throws `TypeError`).
- Before layout completes, `card.width`, `card.height`, `card.measuredWidth`, and `card.measuredHeight` are `0`.

## Building a view tree

Containers are subclasses of [`ViewGroup`](../api/view-group.md), such as `LinearLayout`, `FrameLayout`, and `ConstraintLayout`:

```js
const root = new LinearLayout(activity);
root.orientation = 'vertical';

const first = new TextView(activity);
first.text = 'First';
const second = new View(activity);
const inserted = new TextView(activity);
inserted.text = 'Inserted';

root.addView(first);
root.addView(second, new LinearLayoutParams(LayoutParams.MATCH_PARENT, 120));
root.addView(inserted, 1);

console.log(root.childCount, root.getChildAt(1) === inserted);
```

- `addView(child)`, `addView(child, index)`, `addView(child, params)`, and `addView(child, index, params)` are supported.
- Inspect children with `childCount` and `getChildAt(index)`.

## Attaching to an activity

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new FrameLayout(activity);
  const label = new TextView(activity);
  label.text = 'Hello Nacre';
  page.addView(label, new FrameLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT));
  activity.setContentView(page);
});
```

- Call `activity.setContentView(page)` to display the root view in the activity window.
- Listen for `insetschange` on the root view and read `ev.insets.getInsets(WindowInsetsType.systemBars())` to pad content away from status and navigation bars.

## Adding padding

Use `setPadding(left, top, right, bottom)` in `px` and read back via `paddingLeft`, `paddingTop`, `paddingRight`, and `paddingBottom`:

```js
plain.setPadding(10, 20, 30, 40);
console.log(plain.paddingLeft, plain.paddingTop, plain.paddingRight, plain.paddingBottom);
```

For outer spacing between siblings, use `setMargins(left, top, right, bottom)` or margin fields on [`MarginLayoutParams`](../api/margin-layout-params.md) (or `LinearLayoutParams`, `FrameLayoutParams`, `ConstraintLayoutParams`).

## Hiding and showing views

```js
box.visibility = 'gone';
box.visibility = 'invisible';
box.visibility = 'visible';
```

- `'gone'`: hidden and takes no layout space.
- `'invisible'`: hidden, but preserves its layout space.
- `'visible'`: shown normally.
- To fade a view without hiding layout, adjust `box.alpha` (`0` to `1`).

## Removing views

```js
root.removeView(box);
console.log(root.childCount);
root.removeAllViews();
console.log(root.childCount);
```

- `removeView(view)` removes one child; `removeAllViews()` clears all children.

## Reading laid-out position and size

After `activity.setContentView(root)`, the `layout` event fires synchronously when layout bounds change:

```js
box.addEventListener('layout', () => {
  console.log(box.left, box.top, box.width, box.height);
}, { once: true });

activity.setContentView(root);
```

- `layout` is dispatched **synchronously** and is not cancelable.
- Once laid out, read `left`, `top`, `right`, `bottom`, `width`, `height`, `measuredWidth`, and `measuredHeight` in `px`.
- Call `view.requestLayout()` when modifying dimensions or content that requires a fresh layout pass.

## See also

- [`View`](../api/view.md): shared properties, methods, and events
- [`ViewGroup`](../api/view-group.md): `addView()`, `removeView()`, `childCount`, `getChildAt()`
- [`LayoutParams`](../api/layout-params.md) and [`MarginLayoutParams`](../api/margin-layout-params.md)
- [`Activity`](../api/activity.md): `setContentView()`, `density`, `currentFocus`
- [Arranging views with layout containers](layouts.md): `LinearLayout`, `FrameLayout`, and `ConstraintLayout`
