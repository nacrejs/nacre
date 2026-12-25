---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#setGapStrategy"
---

# `StaggeredGridLayoutManager`：`gapStrategy` 属性

**`gapStrategy`** 属性表示项的大小变了、列与列之间出现空当时，瀑布流怎么处理。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'moveItemsBetweenSpans'` | 把项在列之间挪动，填掉空当 |
| `'none'` | 不处理，空当留着 |

- 可读：是。
- 可写：是。随时能写，读回的是写进去的值。
- 默认值：`'moveItemsBetweenSpans'`。
- 用着它的列表在页面上时，改了马上生效。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，`gapStrategy` 保持原来的值：

```
[Nacre] gapStrategy has no value "bad"; expected one of: none / moveItemsBetweenSpans, ignored
```

## 示例

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2 });
lm.gapStrategy = 'none';
console.log(lm.gapStrategy);
```

**结果**：控制台输出 `none`。

## 对应的 Android API

`StaggeredGridLayoutManager.setGapStrategy(int)` 和 `getGapStrategy()`。`GAP_HANDLING_MOVE_ITEMS_BETWEEN_SPANS` 写成 `'moveItemsBetweenSpans'`，`GAP_HANDLING_NONE` 写成 `'none'`。

## 参见

- [`invalidateSpanAssignments()`](invalidatespanassignments.md)：重新分配每一项在哪一列
- [枚举](../enums.md)
