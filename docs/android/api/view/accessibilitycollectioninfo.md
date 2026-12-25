---
type: reference
native: "android.view.accessibility.AccessibilityNodeInfo#setCollectionInfo"
---

# `View`：`accessibilityCollectionInfo` 属性

**`accessibilityCollectionInfo`** 属性写在一个容器上，告诉读屏（TalkBack）它里面的视图排成一个列表或者表格：有几行几列、能选几项。读屏进入这个容器时念「列表，12 项」这类话，配合每一项上的 [`accessibilityCollectionItemInfo`](accessibilitycollectioniteminfo.md) 念「第 3 项」。

## 值

一个对象，或者 `null`（不是列表或表格）：

| 成员 | 是什么 |
| --- | --- |
| `rowCount` | 有几行，整数，不能是负数。不写或者写 `null` 是不知道 |
| `columnCount` | 有几列，整数，不能是负数。不写或者写 `null` 是不知道 |
| `isHierarchical` | 是不是一棵树（项里面还有项），布尔值，默认 `false` |
| `selectionMode` | 能选几项：`'none'`（不能选，默认）、`'single'`（一次一项）、`'multiple'`（多项） |
| `itemCount` | 一共几项，包括标题、分隔这类不算数的。整数，不能是负数，`null` 是不知道。Android 15 起才有 |
| `importantForAccessibilityItemCount` | 读屏算数的有几项（不算标题、分隔），整数，不能是负数，`null` 是不知道。Android 15 起才有 |

- 可读：是。读回一个冻结的对象，这一版系统有的成员都在，没写的是默认值。没写过新的值时，每次读到同一个对象。
- 可写：是。视图自由时也能写，放进页面时交给系统。写进去的是一份副本。
- 默认值：`null`。
- 写一次换掉整个对象。
- **Android 15 以前**没有 `itemCount` 和 `importantForAccessibilityItemCount`：写了当成不认识的成员，不报错也不检查，读回的对象里没有这两个成员。
- 一般的列表写 `rowCount` 是项数、`columnCount` 是 1；网格写行数和列数。
- [`RecyclerView`](../recycler-view.md) 自己会按排列方式告诉读屏行数和列数，不用写；写了的话，以写的为准。

### 写错时

`selectionMode` 的名字不认识，不抛异常。控制台输出一条警告，值不变：

```
[Nacre] accessibilityCollectionInfo.selectionMode has no value "singel"; expected one of: none / single / multiple, ignored
```

别的写错抛异常，值不变：

| 写了什么 | 异常 |
| --- | --- |
| 不是对象，也不是 `null` | `TypeError`：`accessibilityCollectionInfo: expected an object or null, got 3` |
| 个数转换出来不是有限的数（`'abc'`） | `TypeError`：`accessibilityCollectionInfo.columnCount: expected a finite number, got "abc"` |
| 个数是负数 | `RangeError`：`accessibilityCollectionInfo.rowCount: -1 is negative` |

个数按 `Number()` 转换后向零取整：`2.7` 得到 2，`'3'` 得到 3。`isHierarchical` 按真假值转换。不认识的成员不看。

## 示例

```js
const months = new LinearLayout();
months.orientation = 'vertical';
months.accessibilityCollectionInfo = { rowCount: 12, columnCount: 1 };
['一月', '二月', '三月'].forEach((name, i) => {
  const row = new TextView();
  row.text = name;
  row.accessibilityCollectionItemInfo = { rowIndex: i };
  months.addView(row);
});
console.log(JSON.stringify(months.accessibilityCollectionInfo));
```

**效果**：在 Android 17 上，控制台输出 `{"rowCount":12,"columnCount":1,"isHierarchical":false,"selectionMode":"none","itemCount":null,"importantForAccessibilityItemCount":null}`。读屏进入这一块时念它是一个 12 项的列表，停在「二月」上时念它是第 2 项。

## 对应的 Android API

Java 的 `View` 没有设这个的方法：`ListView`、`GridView`、`RecyclerView` 自己在 `onInitializeAccessibilityNodeInfo()` 里调 `AccessibilityNodeInfo.setCollectionInfo(…)`。别的视图要装一个 `View.AccessibilityDelegate` 自己调。

| Java | JS |
| --- | --- |
| `new CollectionInfo(12, 1, false, CollectionInfo.SELECTION_MODE_SINGLE)` | `{ rowCount: 12, columnCount: 1, selectionMode: 'single' }` |
| `CollectionInfo.UNDEFINED`（不知道） | `null` |
| `new CollectionInfo.Builder().setItemCount(14).setImportantForAccessibilityItemCount(12)`（Android 15） | `{ itemCount: 14, importantForAccessibilityItemCount: 12 }` |

## 参见

- [`accessibilityCollectionItemInfo`](accessibilitycollectioniteminfo.md)：每一项在哪
- [让读屏念对你的界面](../../guides/accessibility.md#列表和表格)
