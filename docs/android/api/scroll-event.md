---
type: reference
native: android.view.View.OnScrollChangeListener
---

# `ScrollEvent`

**`ScrollEvent`** 表示视图滚动位置发生变化时触发的同步事件对象。[`View`](view.md)、[`ScrollView`](scroll-view.md)、[`HorizontalScrollView`](horizontal-scroll-view.md) 和 [`RecyclerView`](recycler-view.md) 派发的 `scroll` 事件都是这个类。

事件中所有位置字段单位均为原生物理像素（`px`）。事件不可取消。

**继承关系**：[`Event`](event.md) → `ScrollEvent`

## 构造函数

```js
new ScrollEvent(type, init?)
```

- `type`：`string`，事件名（通常为 `'scroll'`）。
- `init`：可选对象，可指定 `EventInit` 字段以及 `scrollX`、`scrollY`、`oldScrollX`、`oldScrollY`（默认均为 `0`）。

## 实例属性

还继承 [`Event`](event.md) 的属性。以下属性均为只读：

| 属性 | 说明 |
| --- | --- |
| `scrollX` <small>只读</small> | 当前水平滚动偏移（`px`） |
| `scrollY` <small>只读</small> | 当前竖直滚动偏移（`px`） |
| `oldScrollX` <small>只读</small> | 变化前的水平滚动偏移（`px`） |
| `oldScrollY` <small>只读</small> | 变化前的竖直滚动偏移（`px`） |

## 示例

```js
scrollView.addEventListener('scroll', (e) => {
  const dy = e.scrollY - e.oldScrollY;
  console.log('scrollY:', e.scrollY, 'deltaY:', dy);
});
```

## 对应的 Android API

对应 `View.OnScrollChangeListener#onScrollChange` 与 `RecyclerView.OnScrollListener#onScrolled`。

## 参见

- [`View`](view.md)
- [`ScrollView`](scroll-view.md)
- [`HorizontalScrollView`](horizontal-scroll-view.md)
- [`RecyclerView`](recycler-view.md)
