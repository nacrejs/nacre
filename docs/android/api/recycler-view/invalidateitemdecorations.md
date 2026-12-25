---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#invalidateItemDecorations"
---

# `RecyclerView`：`invalidateItemDecorations()` 方法

**`invalidateItemDecorations()`** 通知挂在页面上的列表重新计算所有项装饰的偏移量并重绘分割线。

修改 [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md) 的属性时运行时会自动调用此刷新；如果仅是外部状态变化需要手动触发重排，可调此方法。

## 语法

```js
invalidateItemDecorations()
```

### 异常

- 列表处于自由状态（未挂在页面上）：抛 `InvalidStateError` `DOMException`。

## 示例

```js
list.invalidateItemDecorations();
```

**效果**：挂在页面上的列表在下一次排版和绘制时刷新装饰。

## 对应的 Android API

`RecyclerView.invalidateItemDecorations()`。

## 参见

- [`RecyclerViewItemDecoration`](../recycler-view-item-decoration.md)：项装饰类
- [`addItemDecoration()`](additemdecoration.md)：添加项装饰
