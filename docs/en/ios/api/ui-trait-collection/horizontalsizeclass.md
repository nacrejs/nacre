---
type: reference
native: UITraitCollection.horizontalSizeClass
---

# `UITraitCollection`: `horizontalSizeClass` property

The **`horizontalSizeClass`** property indicates whether there's ample space horizontally.

## Value

A string:

| Value | Meaning |
| --- | --- |
| `'compact'` | Space is compact in this direction |
| `'regular'` | Space is ample in this direction |
| `'unspecified'` | Not specified |

- On iPhone in portrait, horizontal is `'compact'` and vertical is `'regular'`.

- Read-only. Assigning to it throws `TypeError`.
- It holds the value at the moment `traitCollection` was read and doesn't change afterwards. When the environment changes, views, view controllers, and scenes fire [`traitchange`](../ui-trait-collection.md#the-traitchange-event); read `traitCollection` again for the new value.

## Examples

```js
const view = new UIView();
console.log(view.traitCollection.horizontalSizeClass);
```

**Result**: prints `compact` on iPhone in portrait.

## Corresponding iOS API

`UITraitCollection.horizontalSizeClass`.

## See also

- [`UITraitCollection`](../ui-trait-collection.md)
- [`verticalSizeClass`](verticalsizeclass.md)
