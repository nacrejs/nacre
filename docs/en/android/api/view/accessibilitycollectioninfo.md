---
type: reference
native: "android.view.accessibility.AccessibilityNodeInfo#setCollectionInfo"
---

# `View`: `accessibilityCollectionInfo` property

The **`accessibilityCollectionInfo`** property is written on a container to tell the screen reader (TalkBack) that the views inside it make up a list or a table: how many rows and columns, and how many items can be selected. When the screen reader enters the container it says things like "list, 12 items", and with [`accessibilityCollectionItemInfo`](accessibilitycollectioniteminfo.md) on each item it says "item 3".

## Value

An object, or `null` (not a list or a table):

| Member | What it is |
| --- | --- |
| `rowCount` | How many rows, a whole number, not negative. Left out or `null`: not known |
| `columnCount` | How many columns, a whole number, not negative. Left out or `null`: not known |
| `isHierarchical` | Whether it is a tree (items have items of their own), a boolean; defaults to `false` |
| `selectionMode` | How many items can be selected: `'none'` (none, the default), `'single'` (one at a time), `'multiple'` (several) |
| `itemCount` | How many items in all, headings and dividers that don't count included. A whole number, not negative; `null` is not known. Android 15 and later only |
| `importantForAccessibilityItemCount` | How many items the screen reader counts (not headings or dividers), a whole number, not negative; `null` is not known. Android 15 and later only |

- Readable: yes. Reads back a frozen object with every member this system version has; members not written have their defaults. As long as no new value has been written, every read gives the same object.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system. What is written is a copy.
- Default: `null`.
- Each write replaces the whole object.
- **Before Android 15** there is no `itemCount` or `importantForAccessibilityItemCount`: writing them is treated as unknown members, with no error and no checks, and they are not in the object read back.
- A plain list has the number of items as `rowCount` and 1 as `columnCount`; a grid has its numbers of rows and columns.
- [`RecyclerView`](../recycler-view.md) tells the screen reader its numbers of rows and columns from its layout manager by itself, so there is no need to write it; if you do, what you write wins.

### Invalid values

An unrecognized `selectionMode` name doesn't throw. The console prints a warning, and the value doesn't change:

```
[Nacre] accessibilityCollectionInfo.selectionMode has no value "singel"; expected one of: none / single / multiple, ignored
```

Other mistakes throw, and the value doesn't change:

| What was written | Exception |
| --- | --- |
| Not an object, and not `null` | `TypeError`: `accessibilityCollectionInfo: expected an object or null, got 3` |
| A count that doesn't convert to a finite number (`'abc'`) | `TypeError`: `accessibilityCollectionInfo.columnCount: expected a finite number, got "abc"` |
| A negative count | `RangeError`: `accessibilityCollectionInfo.rowCount: -1 is negative` |

Counts are converted with `Number()` and then truncated toward zero: `2.7` gives 2, `'3'` gives 3. `isHierarchical` is converted by truthiness. Unknown members are ignored.

## Examples

```js
const months = new LinearLayout();
months.orientation = 'vertical';
months.accessibilityCollectionInfo = { rowCount: 12, columnCount: 1 };
['January', 'February', 'March'].forEach((name, i) => {
  const row = new TextView();
  row.text = name;
  row.accessibilityCollectionItemInfo = { rowIndex: i };
  months.addView(row);
});
console.log(JSON.stringify(months.accessibilityCollectionInfo));
```

**Effect**: On Android 17, the console prints `{"rowCount":12,"columnCount":1,"isHierarchical":false,"selectionMode":"none","itemCount":null,"importantForAccessibilityItemCount":null}`. When the screen reader enters this block it says it is a list of 12 items, and on "February" it says it is item 2.

## Corresponding Android API

Java's `View` has no method for setting this: `ListView`, `GridView` and `RecyclerView` call `AccessibilityNodeInfo.setCollectionInfo(…)` themselves in `onInitializeAccessibilityNodeInfo()`. For other views you have to install a `View.AccessibilityDelegate` and call it yourself.

| Java | JS |
| --- | --- |
| `new CollectionInfo(12, 1, false, CollectionInfo.SELECTION_MODE_SINGLE)` | `{ rowCount: 12, columnCount: 1, selectionMode: 'single' }` |
| `CollectionInfo.UNDEFINED` (not known) | `null` |
| `new CollectionInfo.Builder().setItemCount(14).setImportantForAccessibilityItemCount(12)` (Android 15) | `{ itemCount: 14, importantForAccessibilityItemCount: 12 }` |

## See also

- [`accessibilityCollectionItemInfo`](accessibilitycollectioniteminfo.md): where each item is
- [Make the screen reader read your interface correctly](../../guides/accessibility.md#lists-and-tables)
