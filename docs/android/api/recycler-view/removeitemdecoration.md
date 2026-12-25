---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#removeItemDecoration"
---

# `RecyclerView`：`removeItemDecoration()` 方法

**`removeItemDecoration()`** 从列表移除一个之前添加的 [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md)。视图自由时就能调用；挂在页面上时立即刷新排版和绘制。

## 语法

```js
removeItemDecoration(decoration)
```

### 参数

- `decoration`：要移除的 [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md)。

### 异常

- 缺少参数或 `decoration` 不是 `RecyclerViewItemDecoration`：抛 `TypeError`。
- `decoration` 不在这个列表的装饰里：抛 `NotFoundError` `DOMException`。

## 示例

```js
const list = new RecyclerView();
const decor = new RecyclerViewItemDecoration({ offsets: { bottom: 8 } });
list.addItemDecoration(decor);
list.removeItemDecoration(decor);
```

**效果**：装饰从 `list.itemDecorations` 中移除。

## 对应的 Android API

`RecyclerView.removeItemDecoration(decor)`。

## 参见

- [`addItemDecoration()`](additemdecoration.md)：添加项装饰
- [`itemDecorations`](itemdecorations.md)：查看已添加的装饰
