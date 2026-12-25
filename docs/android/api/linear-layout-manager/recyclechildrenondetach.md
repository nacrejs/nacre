---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#setRecycleChildrenOnDetach"
---

# `LinearLayoutManager`：`recycleChildrenOnDetach` 属性

**`recycleChildrenOnDetach`** 属性表示列表从页面上拿下来时，是否把屏幕上的格子都收回复用池。

## 值

布尔值。

- 可读：是。
- 可写：是。随时能写，读回的是写进去的值。写入时按真假值转换。
- 默认值：`false`。
- `false`：列表拿下来时格子保持原样。
- `true`：列表拿下来时系统把格子收回复用池。复用池放不下的格子被丢掉，变回自由的视图。

### 写错时

不报错。任何值都按真假值转换。

## 示例

```js
const lm = new LinearLayoutManager({ recycleChildrenOnDetach: true });
console.log(lm.recycleChildrenOnDetach);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`LinearLayoutManager.setRecycleChildrenOnDetach(boolean)` 和 `getRecycleChildrenOnDetach()`。

## 参见

- [`RecyclerView`](../recycler-view.md#格子建填复用)：格子怎么复用
