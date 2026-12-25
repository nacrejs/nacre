---
type: reference
native: "androidx.constraintlayout.widget.ConstraintLayout#ConstraintLayout(Context)"
---

# `ConstraintLayout()` constructor

The **`ConstraintLayout()`** constructor creates a new [`ConstraintLayout`](../constraint-layout.md): a container that places its children by constraints, where each child's edges align to edges of the container or of other children.

## Syntax

```
new ConstraintLayout()
```

### Parameters

None. Parameters you pass are ignored.

### Return value

A new `ConstraintLayout`, which is free: it doesn't belong to any activity and has no children. It has no background and is transparent.

### Exceptions

Calling `ConstraintLayout()` without `new` throws `TypeError`.

## Description

How a child is placed is written on its [`layout.constraints`](../view/layout.md#constraints); for all the ways to write it, see [`ConstraintLayout`](../constraint-layout.md#constraints).

- When a child doesn't write the width and height in `layout`, they default to `'wrapContent'` × `'wrapContent'`.
- A child that writes no constraints is placed at the top-left corner. `layout.gravity` has no effect here.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const card = new ConstraintLayout();
  const avatar = new View();
  const name = new TextView();
  avatar.layout = {
    width: 48,
    height: 48,
    margin: 16,
    constraints: { start: 'parent', top: 'parent' },
  };
  avatar.background = new ColorDrawable('#90caf9');
  name.text = 'Someone';
  name.layout = {
    margin: { start: 12 },
    constraints: { start: { to: avatar, edge: 'end' }, top: avatar, bottom: avatar },
  };
  card.addView(avatar);
  card.addView(name);
  e.activity.contentView = card;
});
```

**Effect**: At the top-left of the activity, 16 dp from both edges, is a light blue square of 48 × 48 dp, and the text "Someone" is 12 dp to its right, aligned to the square's top and bottom edges, so it is vertically centered in the square's height. Part of the square may be under the status bar; to avoid that, see [Avoiding the system bars and the cutout](../../guides/window-insets.md).

## Corresponding Android API

`ConstraintLayout(Context)`, in AndroidX's `androidx.constraintlayout` library. In Java, creating a view requires passing an activity; here `new` takes no parameters, and the view belongs to whichever activity's tree you put it in; see [Native classes](../native-classes.md#a-view-is-created-free).

## See also

- [`ConstraintLayout`](../constraint-layout.md): all members and how to write constraints
- [`View`: `layout`](../view/layout.md#constraints): a child's constraints
- [Laying out with layout containers](../../guides/layouts.md)
