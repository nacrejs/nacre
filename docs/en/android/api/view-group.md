---
type: reference
native: android.view.ViewGroup
status: partial
---

# `ViewGroup`

**`ViewGroup`** is the base class of containers that can hold any number of child views. It manages the tree of child views: adding, removing, and ordering them; where the children are placed is decided by the concrete subclass.

`ViewGroup` can't be created directly with `new`; use one of its subclasses:

| Subclass | How it places children |
| --- | --- |
| [`LinearLayout`](linear-layout.md) | In a single row or column |
| [`FrameLayout`](frame-layout.md) | Stacked on top of each other, each sticking to a side according to its own `layout.gravity` |
| [`ConstraintLayout`](constraint-layout.md) | By constraints, aligned to the edges of the container or of other children |

[`ScrollView`](scroll-view.md) and [`HorizontalScrollView`](horizontal-scroll-view.md) hold a single piece of content, and the children of a [`RecyclerView`](recycler-view.md) are added and removed by the system; they are not `ViewGroup`s and have no `addView()`.

The tree of children is kept in JS: you can build a tree among free containers too, and `children` and `parent` can be read at any time; when a container is put into an activity, the whole tree is put in together. See [Native classes](native-classes.md#the-tree-is-kept-in-js).

**Inheritance**: `EventTarget` → [`View`](view.md) → `ViewGroup`

To learn how to lay out with these three containers, see the guide [Laying out with layout containers](../guides/layouts.md).

## Constructor

None. `new ViewGroup()` throws `TypeError`:

```
Illegal constructor: ViewGroup is abstract and cannot be constructed; extend a concrete class such as LinearLayout
```

A JS class that extends `ViewGroup` directly (`class MyGroup extends ViewGroup {}`) throws the same way on `new`. To make your own container, extend `LinearLayout`, `FrameLayout`, or `ConstraintLayout`.

## Instance properties

It also inherits the properties of [`View`](view.md), such as `layout`, padding, and `background`.

| Property | Description |
| --- | --- |
| [`children`](view-group/children.md) <small>read-only</small> | All child views, as a frozen array |
| [`clipChildren`](view-group/clipchildren.md) | Whether the part of a child that goes outside the container is drawn |
| [`clipToPadding`](view-group/cliptopadding.md) | Whether children are drawn into the container's padding |
| [`touchIntercept`](view-group/touchintercept.md) | When the container steals touches from its descendants |

## Instance methods

It also inherits the methods of [`View`](view.md), such as `measure()` and `animate()`.

| Method | Description |
| --- | --- |
| [`addView()`](view-group/addview.md) | Adds a child view, or moves it to another position |
| [`removeView()`](view-group/removeview.md) | Removes a child view |
| [`removeAllViews()`](view-group/removeallviews.md) | Removes all child views |

## Events

Besides inheriting the [events](view.md#events) of `View`, such as `click` and `layoutchange`, it has an interception query dispatched before delivering touches to children:

| Event | Description |
| --- | --- |
| [`touchintercept`](view-group/touchintercept-event.md) | Dispatched synchronously before delivering a touch to children; call `preventDefault()` to intercept |

## Tree rules

- A view has only one parent at a time. Adding it under another container moves it over; you don't need to remove it first.
- The tree can't contain a cycle: adding a container itself or one of its ancestors into it throws `HierarchyRequestError`.
- Removing a view that isn't one of its children throws `NotFoundError`.
- When the container is in an activity, a view added to it is put into the same activity right away; a removed view is taken off the activity and becomes free again. Its state and listeners are kept.
- When a view moves from one container to another, its [`layout`](view/layout.md) goes with it: the fields you have written are carried over and read by the new parent; width and height you haven't written are replaced by the new parent's defaults.

## Examples

```js
const screen = new LinearLayout();
screen.orientation = 'vertical';
const header = new FrameLayout();
const body = new LinearLayout();
screen.addView(header);
screen.addView(body);
const title = new TextView();
title.text = 'Settings';
header.addView(title);
console.log(screen.children.length, title.parent === header, title.activity);
```

**Result**: The console prints `2 true null`: the tree is built, but it hasn't been put into an activity yet, so `title.activity` is `null`.

```js
class Toolbar extends LinearLayout {
  /** @param {string} title */
  constructor(title) {
    super();
    this.paddingStart = 16;
    this.paddingEnd = 16;
    const label = new TextView();
    label.text = title;
    label.layout = { width: 0, height: 'wrapContent', weight: 1 };
    this.addView(label);
  }

  /** @param {View} action */
  addAction(action) {
    this.addView(action);
  }
}
const toolbar = new Toolbar('Settings');
toolbar.addAction(new View());
console.log(toolbar.children.length, toolbar instanceof ViewGroup);
```

**Result**: The console prints `2 true`: a title plus a button. A JS class extends `LinearLayout` to wrap a group of views into your own container.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `group.addView(child)` | `group.addView(child)` |
| `group.addView(child, 0)` | `group.addView(child, { index: 0 })` |
| `group.addView(child, params)` | `child.layout = { … }; group.addView(child)` |
| `group.removeView(child)` | `group.removeView(child)` |
| `group.removeViewAt(i)` | `group.removeView(group.children[i])` |
| `group.removeAllViews()` | `group.removeAllViews()` |
| `group.getChildCount()` | `group.children.length` |
| `group.getChildAt(i)` | `group.children[i]` |
| `group.indexOfChild(child)` | `group.children.indexOf(child)` |
| `group.setClipChildren(false)` | `group.clipChildren = false` |

- In Java, adding a view that already has a parent throws `IllegalStateException`; here it is simply moved over.
- In Java, removing a view that isn't a child does nothing; here it throws `NotFoundError`.
- In Java you can extend `ViewGroup` and override `onMeasure()` and `onLayout()` to write your own layout; here inheritance exists only in the JS layer, and the system never calls methods that JS overrides. See [Native classes](native-classes.md#inheritance).

## See also

- [`View`](view.md): the inherited members
- [Laying out with layout containers](../guides/layouts.md)
- [Placing views on the screen](../guides/views.md): build a tree, put it into an activity, take it off
- [Native classes](native-classes.md#inheritance): JS classes extending native classes
