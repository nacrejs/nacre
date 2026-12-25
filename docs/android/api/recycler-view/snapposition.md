---
type: reference
native: "androidx.recyclerview.widget.SnapHelper#findSnapView"
---

# `RecyclerView`：`snapPosition` 只读属性

**`snapPosition`** 只读属性是 [`snap`](snap.md) 让列表对齐的那一项在 [`items`](items.md) 里的下标。翻页的列表用它知道现在是第几页。

## 值

整数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。
- `snap` 是 `'none'` 时是 `null`；没有项时也是 `null`。
- `snap` 是 `'page'` 时，是现在铺满列表的那一页；是 `'center'` 时，是中线离列表中线最近的那一项。
- 要知道最后停在哪，在 [`scrollstatechange`](scrollstatechange-event.md) 里等 [`scrollState`](scrollstate.md) 变成 `'idle'` 时读。

在 Pixel 6（Android 17）上：翻页的列表刚放进页面时读到 `0`；甩一下翻到下一页、停下时读到 `1`。

## 示例

```js
const gallery = new RecyclerView();
gallery.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
gallery.snap = 'page';
gallery.items = ['g1', 'g2', 'g3', 'g4'];
const dots = new TextView();
gallery.addEventListener('scrollstatechange', () => {
  if (gallery.scrollState !== 'idle') return;
  const page = gallery.snapPosition;
  if (page !== null) dots.text = (page + 1) + ' / ' + gallery.items.length;
});
```

**效果**：`gallery` 和 `dots` 放进页面、`createview` 里建了铺满的格子后，每翻一页停下，`dots` 显示「2 / 4」这样的页码。

## 对应的 Android API

`SnapHelper.findSnapView(layoutManager)` 拿到格子，再用 `layoutManager.getPosition(view)` 换成下标。JS 里一步读到下标，没有时是 `null`。

## 参见

- [`snap`](snap.md)：停的方式
- [`scrollstatechange`](scrollstatechange-event.md)：什么时候停下
