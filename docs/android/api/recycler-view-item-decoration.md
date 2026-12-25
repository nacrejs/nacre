---
type: reference
native: androidx.recyclerview.widget.RecyclerView.ItemDecoration
status: partial
---

# `RecyclerViewItemDecoration`

**`RecyclerViewItemDecoration`** 为 [`RecyclerView`](recycler-view.md) 提供项四周的排版偏移（`offsets` / `offsetsByViewType`）以及原生绘制的纯色分割线（`divider`）。通过 [`addItemDecoration()`](recycler-view/additemdecoration.md) 把它加到列表上，列表在排版和绘制时按顺序应用所有装饰。

它是纯 JS 状态对象，可以在视图自由时创建和修改，也可以同时加给多个列表。修改它的属性时，挂在页面上正在使用它的列表会自动重新排版和重绘。

**继承关系**：没有父类。

## 构造函数

`new RecyclerViewItemDecoration(options?)`

- `options`：可选对象，可包含 `offsets`、`offsetsByViewType`、`divider`。`null` 或省略相当于空对象；不是对象抛 `TypeError`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `offsets` | 默认给每个格子四周留出的偏移（dp），读取为冻结的 `{ left, top, right, bottom }` |
| `offsetsByViewType` | 按 `viewType` 覆盖的偏移（dp），读取为冻结对象 |
| `divider` | 原生绘制的纯色分割线配置，或 `null` |

### `offsets`

`{ left?: number, top?: number, right?: number, bottom?: number } | null`，默认 `{ left: 0, top: 0, right: 0, bottom: 0 }`。

- 缺省边默认为 `0`，允许负数（用于重叠排版）。
- 任意一边为非有限数（`NaN`、`Infinity` 或无法转为数字）抛 `TypeError`。
- 写 `null` 或 `undefined` 重置为全 `0`。

### `offsetsByViewType`

`Record<string, { left?: number, top?: number, right?: number, bottom?: number }> | null`，默认 `{}`。

- 当某一项的 `viewType` 出现在该对象中时，使用对应的四边偏移替代默认 `offsets`。
- 读取时外层对象与每个条目均为冻结对象。写 `null` 或 `undefined` 重置为空对象。

### `divider`

纯色分割线配置对象或 `null`（默认 `null`）：

| 字段 | 说明 |
| --- | --- |
| `color` | 必填，CSS 颜色字符串（与[颜色](colors.md)格式一致） |
| `thickness` | 线宽（dp），默认 `1`，负数抛 `RangeError` |
| `orientation` | 分割方向：`'vertical'`（竖向列表项间横线，默认）、`'horizontal'`（横向列表项间竖线）、`'both'`（双向） |
| `insetStart` | 起点内缩（dp），默认 `0`，负数抛 `RangeError` |
| `insetEnd` | 终点内缩（dp），默认 `0`，负数抛 `RangeError` |
| `showBeforeFirst` | 是否在第一项/第一行/第一列前绘制，默认 `false` |
| `showAfterLast` | 是否在最后一项/最后一行/最后一列后绘制，默认 `false` |
| `drawOver` | 为 `true` 时在格子之上绘制且不额外占排版空间；为 `false`（默认）时在格子之下绘制并留出 `thickness` 间距 |
| `viewTypes` | 仅对哪些 `viewType` 生效；`null`（默认）表示所有种类 |

构造函数中 `color` 或 `orientation` 非法抛 `TypeError`；在 `decor.divider = ...` 属性赋值中写错时输出 `[Nacre]` 警告并保持原值不变。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();

const decor = new RecyclerViewItemDecoration({
  offsets: { left: 16, right: 16 },
  offsetsByViewType: { header: { top: 12, bottom: 8 } },
  divider: {
    color: '#e0e0e0',
    thickness: 1,
    insetStart: 16,
    insetEnd: 16,
  },
});
list.addItemDecoration(decor);
```

**效果**：列表项左右各留 16 dp 间距，`header` 类型上下额外留白，项与项之间绘制 1 dp 灰色分割线。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `RecyclerView.ItemDecoration` | `new RecyclerViewItemDecoration(options)` |
| `rv.addItemDecoration(decor, index)` | `rv.addItemDecoration(decor, index)` |
| `rv.removeItemDecoration(decor)` | `rv.removeItemDecoration(decor)` |
| `rv.invalidateItemDecorations()` | `rv.invalidateItemDecorations()` |

## 参见

- [`RecyclerView`](recycler-view.md)：列表组件
- [`addItemDecoration()`](recycler-view/additemdecoration.md)：添加项装饰
- [`removeItemDecoration()`](recycler-view/removeitemdecoration.md)：移除项装饰
- [`invalidateItemDecorations()`](recycler-view/invalidateitemdecorations.md)：刷新项装饰
