---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#addItemDecoration"
---

# `RecyclerView`：`addItemDecoration()` 方法

**`addItemDecoration()`** 给列表添加一个 [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md)。视图自由时就能调用；挂在页面上时立即生效。

## 语法

```js
addItemDecoration(decoration)
addItemDecoration(decoration, index)
```

### 参数

- `decoration`：要添加的 [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md)。
- `index`：可选整数，插入位置（`0` 到当前装饰数量之间）；省略时加在末尾。

### 异常

- 缺少参数或 `decoration` 不是 `RecyclerViewItemDecoration`：抛 `TypeError`。
- `decoration` 已经在这个列表里：抛 `InvalidStateError` `DOMException`。
- `index` 小于 `0` 或大于当前装饰数量：抛 `RangeError`。

## 示例

```js
const list = new RecyclerView();
const divider = new RecyclerViewItemDecoration({ divider: { color: '#dddddd', thickness: 1 } });
list.addItemDecoration(divider);
```

**效果**：列表按顺序应用该装饰。

## 对应的 Android API

`RecyclerView.addItemDecoration(decor)` 和 `RecyclerView.addItemDecoration(decor, index)`。

## 参见

- [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md)：项装饰类
- [`removeItemDecoration()`](removeitemdecoration.md)：移除项装饰
- [`itemDecorations`](itemdecorations.md)：查看已添加的装饰
