---
type: reference
native: "android.view.accessibility.AccessibilityNodeInfo#setCollectionItemInfo"
---

# `View`: `accessibilityCollectionItemInfo` property

The **`accessibilityCollectionItemInfo`** property is written on an item of a list or table to tell the screen reader (TalkBack) which row and column it is in, how many rows and columns it spans, and the titles of its row and column. The container it is in has [`accessibilityCollectionInfo`](accessibilitycollectioninfo.md).

## Value

An object, or `null` (not an item of a list or table):

| Member | What it is |
| --- | --- |
| `rowIndex` | Which row, counted from 0; a whole number, not negative. Defaults to 0 |
| `rowSpan` | How many rows it spans; a whole number, at least 1. Defaults to 1 |
| `columnIndex` | Which column, counted from 0; a whole number, not negative. Defaults to 0 |
| `columnSpan` | How many columns it spans; a whole number, at least 1. Defaults to 1 |
| `rowTitle` | The title of its row, a string or `null` (the default). Android 13 and later only |
| `columnTitle` | The title of its column, a string or `null` (the default). Android 13 and later only |
| `sortDirection` | How the column is sorted, written on the column heading: `'none'` (the default), `'ascending'`, `'descending'`, `'other'`. Android 16 QPR2 and later only |

- Readable: yes. Reads back a frozen object with every member this system version has; members not written have their defaults.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system. What is written is a copy.
- Default: `null`.
- Each write replaces the whole object.
- Whether the item is selected and whether it is a heading the screen reader takes from the view's own [`isSelected`](isselected.md) and [`isAccessibilityHeading`](isaccessibilityheading.md); they are not written here.
- **On older systems**, members they lack (the two titles before Android 13, `sortDirection` before Android 16 QPR2) are treated as unknown members: writing them raises no error and is not checked, and they are not in the object read back.
- On the cells of a list, write it in [`bindview`](../recycler-view/bindview-event.md) from `position`. [`RecyclerView`](../recycler-view.md) tells the screen reader each cell's position from its layout manager by itself; if you write it, what you write wins.

### Invalid values

An unrecognized `sortDirection` name doesn't throw. The console prints a warning, and the value doesn't change:

```
[Nacre] accessibilityCollectionItemInfo.sortDirection has no value "up"; expected one of: none / ascending / descending / other, ignored
```

Other mistakes throw, and the value doesn't change:

| What was written | Exception |
| --- | --- |
| Not an object, and not `null` | `TypeError`: `accessibilityCollectionItemInfo: expected an object or null, got "row"` |
| An index or span that doesn't convert to a finite number | `TypeError`: `accessibilityCollectionItemInfo.rowIndex: expected a finite number, got "abc"` |
| A negative index | `RangeError`: `accessibilityCollectionItemInfo.rowIndex: -1 is negative` |
| A span less than 1 | `RangeError`: `accessibilityCollectionItemInfo.rowSpan: 0 is less than 1` |

Indices and spans are converted with `Number()` and then truncated toward zero; titles are converted to strings (`String()`), `2` gives `'2'`. Unknown members are ignored.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.addEventListener('createview', (e) => {
  e.view = new TextView();
});
list.addEventListener('bindview', (e) => {
  const cell = /** @type {TextView} */ (e.view);
  cell.text = 'Payment ' + (e.position + 1);
  cell.accessibilityCollectionItemInfo = { rowIndex: e.position };
});
list.items = ['a', 'b', 'c'];
```

**Effect**: When the screen reader stops on the second cell it says it is item 2 of the list.

## Corresponding Android API

Java's `View` has no method for setting this: a list calls `AccessibilityNodeInfo.setCollectionItemInfo(…)` for each item itself in `onInitializeAccessibilityNodeInfo()`. For other views you have to install a `View.AccessibilityDelegate` and call it yourself.

| Java | JS |
| --- | --- |
| `new CollectionItemInfo(2, 1, 0, 1, false, false)` | `{ rowIndex: 2 }` |
| `new CollectionItemInfo.Builder().setRowTitle("March")` (Android 13) | `{ rowTitle: 'March' }` |
| `setSortDirection(CollectionItemInfo.SORT_DIRECTION_ASCENDING)` (Android 16 QPR2) | `{ sortDirection: 'ascending' }` |

Whether it is a heading and whether it is selected, which Java passes to the constructor, are taken here from the view's `isAccessibilityHeading` and `isSelected`.

## See also

- [`accessibilityCollectionInfo`](accessibilitycollectioninfo.md): the numbers of rows and columns on the container
- [`isSelected`](isselected.md): the selected item
- [Make the screen reader read your interface correctly](../../guides/accessibility.md#lists-and-tables)
