# Placing views on the screen

This guide covers how to put things on the screen: create views, build the views into a tree, put the tree into an activity, and afterward add padding, hide, remove, and reposition views, and read where a view ended up and how large it is. It uses [`View`](../api/view.md), [`ViewGroup`](../api/view-group.md), and an activity's [`contentView`](../api/activity/contentview.md).

Two terms first:

- **View**: a rectangular area on the screen; text, images, and containers are all views. Every view is a `View` or one of its subclasses.
- **Activity**: a screen the system gives the app, which Android calls an Activity. When the app opens, the system creates an activity and dispatches [`activitycreate`](../api/application/activitycreate-event.md) on `application`. What an activity shows is its `contentView`, a tree of views.

Lengths are in [dp](../api/units.md): a length independent of screen density, so 1 dp looks about the same length on different phones.

## Recommended practice

- **Build the interface in `activitycreate`.** When `main.js` runs there is no activity yet; only when an activity arrives do you know where to put things.
- **Build the tree and set the properties first, and write `contentView` once at the end.** While a view is free you can write all of its state and add listeners, and it all takes effect at once when the view is put into an activity.
- **Use a container as the root of an activity.** To stack layers (an overlay or a button on top of the content) use [`FrameLayout`](../api/frame-layout.md); to lay out one section after another downward, use [`LinearLayout`](../api/linear-layout.md).
- **Write position and size on the child's [`layout`](../api/view/layout.md)**, to be read by the parent.
- **To stop showing a view for now, use [`visibility`](../api/view/visibility.md); when it is no longer needed, [`removeView()`](../api/view-group/removeview.md).**
- **To read position and size, wait for [`layoutchange`](../api/view/layoutchange-event.md).** Right after a view is put into an activity the system hasn't laid it out yet, and what you read is `null`.

## A first example

Starting from a blank app: a title line at the top of the activity, a blue square below it, and a line of text below that which you tap to hide and show the square.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 16;
  root.paddingEnd = 16;

  const title = new TextView();
  title.text = 'My views';
  title.textSize = 24;

  const box = new View();
  box.layout = { width: 120, height: 120, margin: { top: 16 } };
  box.background = new ColorDrawable('#1e88e5');

  const toggle = new TextView();
  toggle.text = 'Hide the square';
  toggle.paddingTop = 12;
  toggle.paddingBottom = 12;
  toggle.addEventListener('click', () => {
    const hidden = box.visibility === 'gone';
    box.visibility = hidden ? 'visible' : 'gone';
    toggle.text = hidden ? 'Hide the square' : 'Show the square';
  });

  root.addView(title);
  root.addView(box);
  root.addView(toggle);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
  });
});
```

**Effect**

- Below the status bar is "My views", below it with a 16 dp gap is a blue square of 120 × 120 dp, and below that is "Hide the square". There is 16 dp left on each of the left and right.
- Tapping "Hide the square" makes the square disappear, and "Show the square" moves up to where the square was; tap again and the square comes back.

`root` fills the whole screen, and the status bar covers it. `windowinsetschange` tells you how tall the status bar is; writing that amount as the top padding makes the content start below the status bar. For details, see [Avoiding the system bars and the cutout](window-insets.md).

To try one of the sections below on its own, first write these lines and then append that section's code after them:

```js
const root = new LinearLayout();
root.orientation = 'vertical';
const title = new TextView();
const box = new View();
```

## Creating a view

```js
const card = new View();
card.layout = { width: 'matchParent', height: 80 };
card.background = new ColorDrawable('#f5f5f5');
console.log(card.activity, card.parent, card.frame);
```

**Result**: The console prints `null null null`.

- `new` takes no parameters. The view that is created is **free**: it doesn't belong to any activity and can't be seen on the screen.
- While free you can write state such as background, padding, and `layout`, and the value you write is read back as is; it takes effect once the view is put into an activity.
- Layout results ([`frame`](../api/view/frame.md) and the like) are `null` while free.
- Actions that need an activity, such as `focus()`, throw `InvalidStateError` while free.

For the difference between the four kinds of members, see [Native classes](../api/native-classes.md#the-four-kinds-of-members).

## Building views into a tree

A view is put into a container and becomes its child. Containers are subclasses of [`ViewGroup`](../api/view-group.md): `LinearLayout`, `FrameLayout`, and `ConstraintLayout`.

```js
root.addView(title);
root.addView(box);
const note = new TextView();
note.text = 'Note';
root.addView(note, { index: 1 });
console.log(root.children.length, root.children[1] === note, note.parent === root);
```

**Result**: The console prints `3 true true`: `note` is inserted between `title` and `box`.

- [`addView()`](../api/view-group/addview.md) without `index` adds at the end; with `index` it inserts at that position.
- [`children`](../api/view-group/children.md) is the array of child views, and [`parent`](../api/view/parent.md) is the parent view. The tree is kept in JS, so you can build it among free views too, and read it at any time.
- A view has only one parent. Adding it under another container moves it over; you don't need to remove it first.
- The tree can't contain a cycle: adding a container into itself or its descendants throws `HierarchyRequestError`.

## Putting it into an activity

```js
application.addEventListener('activitycreate', (e) => {
  const page = new FrameLayout();
  const label = new TextView();
  label.text = 'Hello';
  page.addView(label);
  e.activity.contentView = page;
  console.log(label.activity === e.activity);

  const later = new TextView();
  later.text = 'Added later';
  page.addView(later);
  console.log(later.activity === e.activity);
});
```

**Result**: The console prints `true` twice.

- When you write an activity's [`contentView`](../api/activity/contentview.md), the whole tree is put into the activity together and shown on the screen.
- When a child is added to a container that is already in an activity, the child is put into the same activity right away, and the state written on it earlier and the listeners added to it take effect.
- When you switch to a different `contentView`, the original tree is taken off the activity and becomes free again. Writing `null` makes the activity show nothing.
- The root view always fills the whole activity, and its `layout` has no effect. It starts at the very top of the screen, with the status bar and navigation bar covering it.

## Leaving padding

Padding is the blank space between a view's edge and its content (text, child views). Each of the four directions is a property:

```js
root.paddingTop = 24;
root.paddingBottom = 24;
root.paddingStart = 16;
root.paddingEnd = 16;
```

**Effect**: After `root` is put into an activity, the children are 24 dp from its top and bottom and 16 dp from its left and right.

Horizontally there are start and end, not left and right: in left-to-right languages start is the left; when the system language is written right to left, such as Arabic and Hebrew, start is the right. See [Units](../api/units.md#left-and-right-versus-start-and-end).

Padding can be fractional or negative. For the distance to other views, use margin, written on [`layout.margin`](../api/view/layout.md#margin).

## Hiding and showing

```js
box.visibility = 'gone';
box.visibility = 'invisible';
box.visibility = 'visible';
```

**Effect**

- `'gone'`: not shown and takes no space, and the views after it move forward.
- `'invisible'`: not shown, with its space left empty.
- `'visible'`: shown.

A hidden view is still in the tree, with its state and listeners intact; see [`visibility`](../api/view/visibility.md).

To just make it fainter, write [`alpha`](../api/view/alpha.md): 0 is fully transparent and 1 is opaque.

## Removing a view

```js
root.addView(box);
root.removeView(box);
console.log(box.parent, root.children.includes(box));
```

**Result**: The console prints `null false`.

- [`removeView()`](../api/view-group/removeview.md) removes one child, and [`removeAllViews()`](../api/view-group/removeallviews.md) removes all of them.
- A removed view becomes free again. Its state and listeners are kept: if you keep the object, you can add it back as it was later; for ones you no longer use, just don't keep a reference, and they are reclaimed automatically.
- Removing a view that isn't a child throws `NotFoundError`.

## Moving a view elsewhere and reordering

```js
const left = new LinearLayout();
const right = new LinearLayout();
left.addView(box);
left.addView(title);
right.addView(box);
left.addView(title, { index: 0 });
console.log(left.children.length, box.parent === right);
```

**Result**: The console prints `1 true`.

- Calling `addView()` on a new container moves the view over from its original container.
- Calling `addView()` once more on the same container reorders: `index` is the position it takes after the move.
- When a view moves under a new container, the fields written in its `layout` go with it and are read by the new parent; width and height that were never written are replaced by the new parent's defaults. See [`layout`](../api/view/layout.md).

## Reading where a view is and how large it is

The system lays out after the current piece of JS has finished running. After a layout, when the view's position or size has changed, it dispatches [`layoutchange`](../api/view/layoutchange-event.md):

```js
box.layout = { width: 120, height: 120 };
box.addEventListener('layoutchange', () => {
  const f = box.frame;
  const w = box.locationInWindow;
  if (f === null || w === null) return;
  console.log(f.x, f.y, f.width, f.height, w.x, w.y);
});
root.addView(box);
```

**Effect**: After `root` is put into an activity and laid out, the console prints `box`'s position relative to `root`, its width and height (120, 120), and its position in the window. All in dp.

- [`frame`](../api/view/frame.md): position and size relative to the parent's top-left corner.
- [`locationInWindow`](../api/view/locationinwindow.md): the position in the window, used to align two views that aren't in the same parent.
- Both are layout results, and are `null` while free and before the first layout, so check for null before reading.
- A listener added before the `layoutchange` happens receives the first layout after the view is put into an activity.

To know how large a view needs to be before putting it in, use [`measure()`](../api/view/measure.md):

```js
application.addEventListener('activitycreate', (e) => {
  const page = new FrameLayout();
  const tip = new TextView();
  tip.text = 'A line of hint text';
  page.addView(tip);
  e.activity.contentView = page;
  const size = tip.measure({ maxWidth: 200 });
  if (size === null) return;
  console.log(size.width <= 200);
});
```

**Result**: The console prints `true`: how large the text measures when the width is at most 200 dp. `measure()` doesn't change the view's laid-out position.

## After an activity is destroyed

When an activity is destroyed, the whole tree on it becomes free again, and the tree and state in JS don't change, so they can be put into a new activity. For when an activity is destroyed and how to build the interface when a new one arrives, see [Handling activities and their lifecycle](activities.md#when-the-activity-is-destroyed).

## See also

- [`View`](../api/view.md): the properties, methods, and events all views share
- [`ViewGroup`](../api/view-group.md): `addView()`, `removeView()`, `children`
- [`Activity`: `contentView`](../api/activity/contentview.md): what an activity shows
- [Laying out with layout containers](layouts.md): how `LinearLayout`, `FrameLayout`, and `ConstraintLayout` place children
- [Avoiding the system bars and the cutout](window-insets.md)
- [Native classes](../api/native-classes.md): free and attached, the four kinds of members
