---
type: reference
native: "android.view.View#View(Context)"
---

# `View()` constructor

The **`View()`** constructor creates a free [`View`](../view.md): with no content, no background, and not yet belonging to any activity.

## Syntax

```
new View()
```

### Parameters

None. Extra parameters are ignored.

### Return value

A new `View`. Each of its properties has its default value, and [`activity`](activity.md) and [`parent`](parent.md) are `null`.

### Exceptions

None.

## Description

The view that is created is [free](../native-classes.md#a-view-is-created-free): you can write padding, background, and layout, add listeners, and add it to other views; it is shown on the screen only once it is put into an activity.

`View` itself draws no content and can't hold children. It suits color blocks, dividers, and blank spacers: once you set a background and a size it can be seen. To hold children, use a subclass of [`ViewGroup`](../view-group.md), such as [`LinearLayout`](../linear-layout.md).

`View` is the base class of all views; the constructors of classes such as `TextView` and `LinearLayout` don't take parameters either, and the views they create are free in the same way.

## Examples

```js
const divider = new View();
divider.layout = { width: 'matchParent', height: 1 };
divider.background = new ColorDrawable('#dddddd');
console.log(divider.activity, divider instanceof EventTarget);
```

**Result**: The console prints `null true`. After it is put into a vertical `LinearLayout`, `divider` is a light gray line 1 dp high spanning the parent.

## Corresponding Android API

`new View(context)`. In JS no `Context` is passed: whichever activity the view is put into, the native view is created on that activity. It is created without the system theme's style.

## See also

- [Native classes](../native-classes.md#a-view-is-created-free): free and attached
- [`layout`](layout.md): the view's size and position in its parent
- [Placing views on the screen](../../guides/views.md)
