---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onChildDraw"
---

# `RecyclerViewItemOffsetEvent`：`dx` 属性

**`dx`** 只读属性是这一帧格子横着离它的位置多远，单位是 [dp](../units.md)。

## 值

数，可以是小数和负数。

- 只读。给它赋值抛 `TypeError`。
- 往左是负数，往右是正数。在 Pixel 6（Android 17）上，手指往左划一项，`itemswipemove` 的 `dx` 到过 -100 以下。
- 没有取消这一帧时，系统按它平移格子，格子的 [`translationX`](../view/translationx.md) 跟着变：在监听器里读到的是屏幕上的值。调了 `preventDefault()`，格子不动（`translationX` 一直是 0），`dx` 照样报手指带到了哪里，这一项也照样能划走。
- 只能竖着拖的列表上，`itemdragmove` 的 `dx` 是 0。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
/** @type {WeakMap<View, View>} */
const fronts = new WeakMap();
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.swipeDirections = ['left'];
list.addEventListener('createview', (e) => {
  const cell = new FrameLayout();
  cell.background = new ColorDrawable('#e53935');
  cell.layout = { width: 'matchParent', height: 64 };
  const front = new TextView();
  front.background = new ColorDrawable('#ffffff');
  front.layout = { width: 'matchParent', height: 'matchParent' };
  cell.addView(front);
  fronts.set(cell, front);
  e.view = cell;
});
list.addEventListener('itemswipemove', (e) => {
  const front = e.view === null ? undefined : fronts.get(e.view);
  if (front === undefined) return;
  e.preventDefault();
  front.translationX = e.dx;
});
list.addEventListener('itemswipeend', (e) => {
  const front = e.view === null ? undefined : fronts.get(e.view);
  if (front !== undefined) front.translationX = 0;
});
```

**效果**：放进页面后，往左划一项时，格子本身不动，只有上面白色的一层跟着手指往左挪，露出底下的红色背景。划完之后把上面一层挪回原位。

## 对应的 Android API

`ItemTouchHelper.Callback.onChildDraw()` 的参数 `dX`。Java 是像素，这里换成了 dp。

## 参见

- [`dy`](dy.md)
- [`isActive`](isactive.md)
- [`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)
