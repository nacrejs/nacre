---
type: reference
native: androidx.recyclerview.widget.SimpleItemAnimator
status: partial
---

# `RecyclerViewItemAnimator`

**`RecyclerViewItemAnimator`** 是由 JS 回调驱动的自定义列表项动画器，与 [`DefaultItemAnimator`](default-item-animator.md) 共用 [`RecyclerView`](recycler-view.md) 的 [`itemAnimator`](recycler-view/itemanimator.md) 属性槽位。当列表项发生增删、移动或 `viewType` 变更时，系统同步派发 `add`、`remove`、`move`、`change` 回调，JS 可使用 `view.animate()`（返回 `Promise`）或手动调用 `finish()` 驱动动画。

它可以自由创建并在多个列表之间共享。

**继承关系**：没有父类。

## 构造函数

`new RecyclerViewItemAnimator(options?)`

- `options`：可选对象，可包含 `addDuration`、`removeDuration`、`moveDuration`、`changeDuration`、`supportsChangeAnimations`、`add`、`remove`、`move`、`change`。`null` 或省略相当于空对象；不是对象抛 `TypeError`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `addDuration` | 新增项动画时长（ms），默认 `120` |
| `removeDuration` | 删除项动画时长（ms），默认 `120` |
| `moveDuration` | 移动项动画时长（ms），默认 `250` |
| `changeDuration` | 变更项动画时长（ms），默认 `250` |
| `supportsChangeAnimations` | `viewType` 改变时是否派发 `change` 动画，默认 `true` |
| `add` | 新增项动画回调，或 `null` |
| `remove` | 删除项动画回调，或 `null` |
| `move` | 移动项动画回调，或 `null` |
| `change` | 变更项动画回调，或 `null` |
| `isRunning` <small>只读</small> | 是否有挂在页面上的列表正在运行该动画器驱动的项动画 |

### 回调参数

每个回调接收一个上下文对象，坐标和偏移量单位均为 dp，时长为 ms：

- `add(ctx)` / `remove(ctx)`：`{ view, id, viewType, duration, signal, finish }`。
- `move(ctx)`：`{ view, id, viewType, fromX, fromY, toX, toY, deltaX, deltaY, duration, signal, finish }`。
- `change(ctx)`：`{ oldView, newView, id, oldViewType, newViewType, fromX, fromY, toX, toY, deltaX, deltaY, duration, signal, finish }`。

其中 `signal` 是 `AbortSignal`，当系统或 JS 通过 `endAnimation()` / `endAnimations()` 中止该动画时会立即触发中止；回调返回 `Promise` 时在 settled 后自动完成动画，也可以同步或异步手动调用 `finish()`。若动画被提前中止，之后过时的 `Promise` 结算或 `finish()` 会被安全忽略。

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `endAnimation(view)` | 立即中止指定格子上正在进行的动画，重置其变换和透明度属性，并通知列表完成 |
| `endAnimations()` | 立即中止当前所有正在进行的列表项动画 |

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();

list.itemAnimator = new RecyclerViewItemAnimator({
  addDuration: 200,
  moveDuration: 250,
  add({ view, duration, signal }) {
    view.alpha = 0;
    view.translationY = 16;
    return view.animate({ alpha: 1, translationY: 0 }, { duration, signal });
  },
  move({ view, deltaX, deltaY, duration, signal }) {
    view.translationX = -deltaX;
    view.translationY = -deltaY;
    return view.animate({ translationX: 0, translationY: 0 }, { duration, signal });
  },
});
```

**效果**：新增项从下方 16 dp 处淡入上移，被挤动的项平滑过渡到新位置，如果被 `endAnimation()` 或 `endAnimations()` 中断会立即停止并复位视图属性。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `SimpleItemAnimator` | `new RecyclerViewItemAnimator(options)` |
| `animator.isRunning()` | `animator.isRunning` |
| `animator.endAnimation(holder)` | `animator.endAnimation(view)` |
| `animator.endAnimations()` | `animator.endAnimations()` |

## 参见

- [`DefaultItemAnimator`](default-item-animator.md)：内置默认淡入淡出和位移动画
- [`itemAnimator`](recycler-view/itemanimator.md)：把动画器交给列表
- [`RecyclerView`](recycler-view.md)：列表组件
