---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#setSmoothScrollbarEnabled"
---

# `LinearLayoutManager`：`smoothScrollbarEnabled` 属性

**`smoothScrollbarEnabled`** 属性表示列表算滚动条的三个量时，是否按看得见的格子的大小来估算。

## 值

布尔值。

- 可读：是。
- 可写：是。随时能写，读回的是写进去的值。写入时按真假值转换。
- 默认值：`true`。
- 它影响列表的 [`verticalScrollOffset`](../recycler-view/verticalscrolloffset.md)、[`verticalScrollRange`](../recycler-view/verticalscrollrange.md)、[`verticalScrollExtent`](../recycler-view/verticalscrollextent.md) 和横着的那三个。
- `true`：按排出来的那几格的大小估算。格子一样高时三个量是准的：在 Pixel 6（Android 17）上，100 个 64 dp 高的格子，`verticalScrollRange` 正好是 6400 dp。格子高矮不一时是估的。
- `false`：按「露出来的是第几项、一共几项」算，不看格子的大小。
- 用着它的列表在页面上时，改了马上生效。

### 写错时

不报错。任何值都按真假值转换。

## 示例

```js
const lm = new LinearLayoutManager();
lm.smoothScrollbarEnabled = false;
console.log(lm.smoothScrollbarEnabled);
```

**结果**：控制台输出 `false`。

## 对应的 Android API

`LinearLayoutManager.setSmoothScrollbarEnabled(boolean)` 和 `isSmoothScrollbarEnabled()`。

## 参见

- [`RecyclerView`](../recycler-view.md#没有绝对的滚动位置)：滚动条的三个量为什么是估的
