---
type: reference
native: androidx.recyclerview.widget.RecyclerView.ItemDecoration
---

# `RecyclerItemDecoration`

**`RecyclerItemDecoration`** 用于为 [`RecyclerView`](recycler-view.md) 中的列表项四周添加间距偏移（单位 `px`），支持静态四边偏移或通过 `getItemOffsets` 回调按项视图、适配器位置和总项数动态返回偏移。

配合 `recyclerView.addItemDecoration()`、`removeItemDecoration()` 使用；不再使用时建议调用 `dispose()` 释放原生回调句柄。

## 构造函数

```js
new RecyclerItemDecoration(options?)
```

`options` 为可选对象或 `null`（传非对象如数组或原始类型抛 `TypeError`），支持字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `left` | `number` | 可选，静态左偏移（`px`，默认 `0`） |
| `top` | `number` | 可选，静态上偏移（`px`，默认 `0`） |
| `right` | `number` | 可选，静态右偏移（`px`，默认 `0`） |
| `bottom` | `number` | 可选，静态下偏移（`px`，默认 `0`） |
| `getItemOffsets` | `(view: View, position: number, itemCount: number) => RecyclerItemOffsets \| null \| undefined` | 可选回调，动态计算每一项的 `{ left?, top?, right?, bottom? }`（`px`） |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `setOffsets(offsets)` | 更新静态四边偏移 `{ left?, top?, right?, bottom? }`（`px`） |
| `dispose()` | 释放持有的原生回调与对象引用 |

## 示例

```js
const deco = new RecyclerItemDecoration({
  getItemOffsets(view, position, itemCount) {
    return {
      left: 16,
      top: position === 0 ? 24 : 8,
      right: 16,
      bottom: position === itemCount - 1 ? 24 : 8,
    };
  },
});
recyclerView.addItemDecoration(deco);
```

## 对应的 Android API

`androidx.recyclerview.widget.RecyclerView.ItemDecoration`。

## 参见

- [`DividerItemDecoration`](divider-item-decoration.md)
- [`RecyclerView`](recycler-view.md)
- [做一个列表](../guides/lists.md)
