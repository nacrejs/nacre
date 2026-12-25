---
type: reference
native: "android.view.accessibility.AccessibilityNodeInfo#setCollectionItemInfo"
---

# `View`：`accessibilityCollectionItemInfo` 属性

**`accessibilityCollectionItemInfo`** 属性写在列表或表格的一项上，告诉读屏（TalkBack）它在第几行第几列、跨几行几列、这一行和这一列的标题是什么。它所在的容器要写 [`accessibilityCollectionInfo`](accessibilitycollectioninfo.md)。

## 值

一个对象，或者 `null`（不是列表或表格里的一项）：

| 成员 | 是什么 |
| --- | --- |
| `rowIndex` | 第几行，从 0 数，整数，不能是负数。默认 0 |
| `rowSpan` | 跨几行，整数，至少 1。默认 1 |
| `columnIndex` | 第几列，从 0 数，整数，不能是负数。默认 0 |
| `columnSpan` | 跨几列，整数，至少 1。默认 1 |
| `rowTitle` | 这一行的标题，字符串或者 `null`（默认）。Android 13 起才有 |
| `columnTitle` | 这一列的标题，字符串或者 `null`（默认）。Android 13 起才有 |
| `sortDirection` | 这一列怎么排序，写在列标题上：`'none'`（默认）、`'ascending'`（从小到大）、`'descending'`（从大到小）、`'other'`。Android 16 QPR2 起才有 |

- 可读：是。读回一个冻结的对象，这一版系统有的成员都在，没写的是默认值。
- 可写：是。视图自由时也能写，放进页面时交给系统。写进去的是一份副本。
- 默认值：`null`。
- 写一次换掉整个对象。
- 这一项选没选中、是不是标题，读屏从视图自己的 [`isSelected`](isselected.md) 和 [`isAccessibilityHeading`](isaccessibilityheading.md) 取，不在这里写。
- **更老的系统**没有的成员（Android 13 以前的两个标题，Android 16 QPR2 以前的 `sortDirection`）当成不认识的成员：写了不报错也不检查，读回的对象里没有。
- 列表的格子上，在 [`bindview`](../recycler-view/bindview-event.md) 里按 `position` 写。[`RecyclerView`](../recycler-view.md) 自己会按排列方式告诉读屏每个格子的位置；写了的话，以写的为准。

### 写错时

`sortDirection` 的名字不认识，不抛异常。控制台输出一条警告，值不变：

```
[Nacre] accessibilityCollectionItemInfo.sortDirection has no value "up"; expected one of: none / ascending / descending / other, ignored
```

别的写错抛异常，值不变：

| 写了什么 | 异常 |
| --- | --- |
| 不是对象，也不是 `null` | `TypeError`：`accessibilityCollectionItemInfo: expected an object or null, got "row"` |
| 下标、跨度转换出来不是有限的数 | `TypeError`：`accessibilityCollectionItemInfo.rowIndex: expected a finite number, got "abc"` |
| 下标是负数 | `RangeError`：`accessibilityCollectionItemInfo.rowIndex: -1 is negative` |
| 跨度小于 1 | `RangeError`：`accessibilityCollectionItemInfo.rowSpan: 0 is less than 1` |

下标和跨度按 `Number()` 转换后向零取整；标题按字符串转换（`String()`），`2` 得到 `'2'`。不认识的成员不看。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.addEventListener('createview', (e) => {
  e.view = new TextView();
});
list.addEventListener('bindview', (e) => {
  const cell = /** @type {TextView} */ (e.view);
  cell.text = '第 ' + (e.position + 1) + ' 笔交易';
  cell.accessibilityCollectionItemInfo = { rowIndex: e.position };
});
list.items = ['a', 'b', 'c'];
```

**效果**：读屏停在第二个格子上时念它是列表的第 2 项。

## 对应的 Android API

Java 的 `View` 没有设这个的方法：列表自己在 `onInitializeAccessibilityNodeInfo()` 里给每一项调 `AccessibilityNodeInfo.setCollectionItemInfo(…)`。别的视图要装一个 `View.AccessibilityDelegate` 自己调。

| Java | JS |
| --- | --- |
| `new CollectionItemInfo(2, 1, 0, 1, false, false)` | `{ rowIndex: 2 }` |
| `new CollectionItemInfo.Builder().setRowTitle("三月")`（Android 13） | `{ rowTitle: '三月' }` |
| `setSortDirection(CollectionItemInfo.SORT_DIRECTION_ASCENDING)`（Android 16 QPR2） | `{ sortDirection: 'ascending' }` |

Java 构造时传的「是不是标题」「选没选中」，这里从视图的 `isAccessibilityHeading`、`isSelected` 取。

## 参见

- [`accessibilityCollectionInfo`](accessibilitycollectioninfo.md)：容器上的行数和列数
- [`isSelected`](isselected.md)：选中的那一项
- [让读屏念对你的界面](../../guides/accessibility.md#列表和表格)
