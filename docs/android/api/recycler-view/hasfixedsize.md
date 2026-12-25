---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#setHasFixedSize"
---

# `RecyclerView`：`hasFixedSize` 属性

**`hasFixedSize`** 属性表示列表自己的宽高不随内容变：增删项的时候，不用重新量列表自己有多大。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- `true`：内容变了只重新排列表里面的项，不重新量列表自己。列表的宽高是固定的 dp，或者撑满父视图（`'matchParent'`）时，可以写 `true`。
- `false`：内容变了时，列表自己也重新量一次。
- 两种取值在屏幕上看不出区别，差别只在内容变化时系统做的工作多少。

### 写错时

不报错。值按 JS 的真假值转换：`1` 得到 `true`，`''` 得到 `false`。

## 示例

```js
const list = new RecyclerView();
list.layout = { width: 'matchParent', height: 'matchParent' };
list.hasFixedSize = true;
console.log(list.hasFixedSize);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`RecyclerView.setHasFixedSize()` 和 `hasFixedSize()`。

## 参见

- [`layout`](../view/layout.md)：列表自己的宽高
