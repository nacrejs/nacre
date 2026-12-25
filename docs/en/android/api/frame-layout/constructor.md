---
type: reference
native: "android.widget.FrameLayout#FrameLayout(Context)"
---

# `FrameLayout()` constructor

The **`FrameLayout()`** constructor creates a new [`FrameLayout`](../frame-layout.md): a container that stacks its children in layers, each child placed according to its own [`layout.gravity`](../view/layout.md#gravity).

## Syntax

```
new FrameLayout()
```

### Parameters

None. Parameters you pass are ignored.

### Return value

A new `FrameLayout`, which is free: it doesn't belong to any activity and has no children. It has no background and is transparent.

### Exceptions

Calling `FrameLayout()` without `new` throws `TypeError`.

## Description

When a child doesn't write the width and height in `layout`, they default in a `FrameLayout` to `'matchParent'` × `'matchParent'`, filling the whole `FrameLayout`. When `layout.gravity` isn't written, the child is placed at the top-left corner (the top-right corner in right-to-left languages).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const content = new LinearLayout();
  const fab = new View();
  fab.layout = { width: 56, height: 56, gravity: ['end', 'bottom'], margin: 16 };
  fab.background = new ColorDrawable('#1e88e5');
  root.addView(content);
  root.addView(fab);
  e.activity.contentView = root;
});
```

**Effect**: `content` fills the activity, and `fab` is a blue square of 56 × 56 dp, stacked on top of it and 16 dp from the bottom-right corner. A child added later covers one added earlier. The square's distance from the bottom edge of the screen also has to account for the system navigation bar; see [Avoiding the system bars and the cutout](../../guides/window-insets.md).

## Corresponding Android API

`FrameLayout(Context)`. In Java, creating a view requires passing an activity; here `new` takes no parameters, and the view belongs to whichever activity's tree you put it in; see [Native classes](../native-classes.md#a-view-is-created-free).

## See also

- [`FrameLayout`](../frame-layout.md): all members
- [`View`: `layout`](../view/layout.md): a child's size, margin, and alignment
- [Building dialogs and menus from views](../../guides/overlays.md): stack a layer of views at the top level of an activity
