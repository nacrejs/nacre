---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#setOrientation"
---

# `StaggeredGridLayoutManager`: `orientation` property

The **`orientation`** property says whether the staggered grid is laid out vertically or horizontally.

## Value

One of these strings:

| Value | Effect |
| --- | --- |
| `'vertical'` | Divided into `spanCount` columns, each column laid out downward, and the list scrolls up and down |
| `'horizontal'` | Divided into `spanCount` rows, each row laid out toward the end side, and the list scrolls left and right |

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the value you wrote.
- Default: `'vertical'`.
- When the list using it is in an activity, a change immediately lays it out again.

### Invalid values

Writing a name that isn't in the table: no exception is thrown, the console prints a warning, and `orientation` keeps its previous value:

```
[Nacre] orientation has no value "diagonal"; expected one of: horizontal / vertical, ignored
```

## Examples

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 3 });
lm.orientation = 'horizontal';
console.log(lm.orientation);
```

**Result**: The console prints `horizontal`.

## Corresponding Android API

`StaggeredGridLayoutManager.setOrientation(int)` and `getOrientation()`. `StaggeredGridLayoutManager.VERTICAL` is written as `'vertical'`, and `HORIZONTAL` as `'horizontal'`.

## See also

- [`spanCount`](spancount.md)
- [Enums](../enums.md): why writing a wrong name gives a warning
