---
type: reference
native: android.widget.HorizontalScrollView
---

# `HorizontalScrollView`

**`HorizontalScrollView`** 是水平方向单子视图滚动容器。它继承自 [`FrameLayout`](frame-layout.md)，使用 `addView()` 添加一个需要横向滚动的内容视图（通常是横排的 [`LinearLayout`](linear-layout.md)），并支持程序化平滑滚动、惯性甩动和同步 [`scroll`](scroll-event.md) 事件监听。

**继承关系**：[`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → [`FrameLayout`](frame-layout.md) → `HorizontalScrollView`

横向滚动用法见指南[做一个能滚动的页面](../guides/scrolling.md)。

## 构造函数

```js
new HorizontalScrollView(activity)
```

- `activity`：[`Activity`](activity.md)。必传，传其他值或省略抛 `TypeError`。

## 实例属性

还继承 [`FrameLayout`](frame-layout.md)、[`ViewGroup`](view-group.md) 与 [`View`](view.md) 的全部属性，例如 `scrollX`、`overScrollMode`、`touchIntercept`。

| 属性 | 说明 |
| --- | --- |
| `isFillViewport` | 内容宽度不足可视区时，是否将其拉伸至填满视口，默认 `false` |
| `maxScrollAmount` <small>只读</small> | 方向滚动操作单次最大滚动距离（`px`） |
| `isSmoothScrollingEnabled` | `fullScroll()` 等滚动方法是否启用平滑动画，默认 `true` |

## 实例方法

还继承 [`FrameLayout`](frame-layout.md)、[`ViewGroup`](view-group.md) 与 [`View`](view.md) 的全部方法，例如 `addView(child, params)`、`scrollTo(x, y)`、`scrollBy(dx, dy)`。

| 方法 | 说明 |
| --- | --- |
| `smoothScrollTo(x, y)` | 带平滑动画滚动到目标坐标 `(x, y)`（`px`） |
| `smoothScrollBy(dx, dy)` | 带平滑动画相对当前位置偏移 `(dx, dy)`（`px`） |
| `fullScroll(direction)` | 按 Android 焦点方向常数（如 `17` 向左、`66` 向右）滚动到最左或最右，返回是否实际发生滚动 |
| `fling(velocityX)` | 以指定初始速度 `velocityX`（`px`/秒）触发水平惯性滚动 |

## 事件

继承 [`FrameLayout`](frame-layout.md#事件) 与 [`View`](view.md#事件) 的全部事件，包括：

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `scroll` | [`ScrollEvent`](scroll-event.md) | 滚动位置变化时**同步**派发，事件携带 `scrollX`、`scrollY`、`oldScrollX`、`oldScrollY`（`px`） |

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const hsv = new HorizontalScrollView(activity);

  const row = new LinearLayout(activity);
  row.orientation = 'horizontal';
  for (let i = 1; i <= 20; i++) {
    const chip = new TextView(activity);
    chip.text = 'Tag ' + i;
    chip.setPadding(24, 16, 24, 16);
    row.addView(chip, new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT));
  }

  hsv.addView(row, new FrameLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT));
  activity.setContentView(hsv);
});
```

## 对应的 Android API

`android.widget.HorizontalScrollView`。

## 参见

- [`ScrollView`](scroll-view.md)
- [`FrameLayout`](frame-layout.md)
- [`ScrollEvent`](scroll-event.md)
- [做一个能滚动的页面](../guides/scrolling.md)
