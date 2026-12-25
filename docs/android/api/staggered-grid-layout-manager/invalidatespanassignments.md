---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#invalidateSpanAssignments"
---

# `StaggeredGridLayoutManager`：`invalidateSpanAssignments()` 方法

**`invalidateSpanAssignments()`** 方法让瀑布流忘掉每一项上次被分到哪一列，下次排版时重新分配。

## 语法

```
lm.invalidateSpanAssignments()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

**`DOMException`**

名字是 `InvalidStateError`：这个瀑布流没被放在页面上的列表用着。报错原文：

```
Failed to execute 'invalidateSpanAssignments' on 'StaggeredGridLayoutManager': it is not used by an attached RecyclerView
```

## 说明

瀑布流记着每一项上次分到了哪一列，滚走再滚回来时还放回原来那一列。项的大小变了之后，调它让瀑布流按新的大小重新分。

## 示例

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2 });
try {
  lm.invalidateSpanAssignments();
} catch (err) {
  console.log(err instanceof DOMException, err.name);
}
```

**结果**：控制台输出 `true InvalidStateError`：`lm` 还没被放在页面上的列表用着。

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2 });
const list = new RecyclerView();
list.layoutManager = lm;
list.items = ['a', 'b', 'c', 'd'];

/**
 * 几项的内容变了，格子的高跟着变
 * @param {string[]} ids
 */
function sizesChanged(ids) {
  list.rebindItems(ids);
  if (list.activity !== null) lm.invalidateSpanAssignments();
}
sizesChanged(['b']);
```

**效果**：`b` 在原来的格子上重新派发 `bindview`；`list` 在页面上时，下次排版按新的大小重新分配每一项在哪一列。

## 对应的 Android API

`StaggeredGridLayoutManager.invalidateSpanAssignments()`。

## 参见

- [`gapStrategy`](gapstrategy.md)：列之间出现空当时怎么办
