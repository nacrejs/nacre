---
type: reference
native: "android.view.ViewGroup#addView"
---

# `ViewGroup`: `addView()` method

The **`addView()`** method adds a view to the container, making it a child view. If the view is already somewhere else, it is moved over.

## Syntax

```
addView(child)
addView(child, { index })
```

### Parameters

**`child`**

The view to add. Any [`View`](../view.md) will do: a plain view, text, an image, or another container.

**`options.index`** optional

Its position after being added, counting from 0. When not given, it is added at the end.

- Converted with `Number()` and truncated toward zero: `'1'` is 1, and `1.7` is 1. A value of `undefined` is treated as not given; `null` is 0 under `Number()`.
- The range is 0 to the number of children. When `child` is already in this container, it is a move, and the range is 0 to the number of children minus 1.

When the whole `options` is not given, or is `null` or `undefined`, it is treated as empty.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- No parameters passed: `Failed to execute 'addView' on 'ViewGroup': 1 argument required, but only 0 present.`
- `child` is not a view: `Failed to execute 'addView' on 'ViewGroup': parameter 1 is not of type 'View'.`
- `options` is not an object: `Failed to execute 'addView' on 'ViewGroup': parameter 2 is not of type 'object'.`
- `index` can't be converted to a finite number (`NaN`, `Infinity`, `'abc'`): `addView: expected a finite number, got NaN`.

**`RangeError`**

- `index` is out of range: `Failed to execute 'addView' on 'ViewGroup': index 4 is out of range [0, 3]`.

**`DOMException` (`HierarchyRequestError`)**

- `child` is the container itself, or its parent, or an ancestor several levels up: adding it would form a cycle. `Failed to execute 'addView' on 'ViewGroup': the new child is this view or one of its ancestors`

After a throw the tree doesn't change.

## Description

Wherever `child` currently is, it is first taken out of there:

- In another container: it is taken out of that container and moved here.
- In this container: it is moved to the position `index` points to. Without `index`, it is moved to the end.
- It is some activity's [`contentView`](../activity/contentview.md): that activity's content becomes empty (`contentView` reads `null`).
- It is a scroll view's `contentView`: it is taken out of that scroll view.

After being added:

- When the container is in an activity, `child` and its whole subtree are put into the same activity right away: reading `child.activity` right after the call gives that activity. The state written on them earlier and the listeners added to them take effect.
- When the container is free, `child` is free too. If `child` was in an activity before, it is taken off the activity.
- How `child` is placed follows its [`layout`](../view/layout.md), read by the new parent. The fields you have written are carried over; width and height you haven't written are replaced by the new parent's defaults.

## Examples

```js
const row = new LinearLayout();
const icon = new View();
const title = new TextView();
const badge = new TextView();
title.text = 'Inbox';
badge.text = '3';
row.addView(title);
row.addView(badge);
row.addView(icon, { index: 0 });
console.log(row.children.map((v) => v.constructor.name).join(','));
```

**Result**: The console prints `View,TextView,TextView`: `icon` was inserted at the front.

```js
const left = new LinearLayout();
const right = new LinearLayout();
const card = new View();
left.addView(card);
right.addView(card);
console.log(left.children.length, card.parent === right);
```

**Result**: The console prints `0 true`: adding to `right` moves it over from `left`.

```js
const outer = new LinearLayout();
const inner = new LinearLayout();
outer.addView(inner);
try {
  inner.addView(outer);
} catch (err) {
  console.log(err instanceof DOMException && err.name, inner.children.length);
}
```

**Result**: The console prints `HierarchyRequestError 0`: `outer` is the parent of `inner`, adding it would form a cycle, and the tree doesn't change.

```js
const page = new FrameLayout();
const a = new View();
try {
  page.addView(a, { index: 1 });
} catch (err) {
  console.log(err instanceof RangeError, page.children.length);
}
```

**Result**: The console prints `true 0`: the container is empty, so `index` can only be 0.

## Corresponding Android API

`ViewGroup.addView(View)` and `addView(View, int)`. Among Java's several overloads are ones that take `LayoutParams` and a width and height; here how a child is placed is written on the child's [`layout`](../view/layout.md), and `addView()` only decides where it is added.

In Java, adding a view that already has a parent throws `IllegalStateException`, and you have to remove it from its old parent first; here it is simply moved over. In Java, an `index` of -1 means add at the end; here not giving `index` means add at the end, and -1 throws `RangeError`.

## See also

- [`removeView()`](removeview.md): remove a child view
- [`children`](children.md): all the child views
- [`View`: `layout`](../view/layout.md): how a child is placed in its parent
- [Native classes](../native-classes.md#the-tree-is-kept-in-js): the tree is kept in JS
