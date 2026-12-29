---
type: reference
native: android.widget.FrameLayout
---

# `FrameLayout`

**`FrameLayout`** 是层叠布局容器：子视图从同一块区域叠放绘制，后添加的画在上面。每个子视图可通过 [`FrameLayoutParams`](frame-layout-params.md) 的 `gravity` 指定贴靠方向或居中对齐，并通过外边距留出间距。

**继承关系**：[`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → `FrameLayout`

怎么用它叠放视图或贴角布局，见指南[用布局容器排版](../guides/layouts.md)。

## 构造函数

```js
new FrameLayout(activity)
```

- `activity`：[`Activity`](activity.md)。必传，传其他值或省略抛 `TypeError`。

## 实例属性

还继承 [`ViewGroup`](view-group.md) 与 [`View`](view.md) 的全部属性，例如 `childCount`、`touchIntercept`、`layoutParams`。

| 属性 | 说明 |
| --- | --- |
| `measureAllChildren` | 测量自身大小时是否也计入 `visibility === 'gone'` 的子视图，默认 `false` |

## 实例方法

继承 [`ViewGroup`](view-group.md) 与 [`View`](view.md) 的全部方法，例如 `addView(child, params)`、`removeView()`、`getChildAt()`。

## 事件

继承 [`ViewGroup`](view-group.md#事件) 与 [`View`](view.md#事件) 的全部事件，包括 `touchintercept`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);

  const backdrop = new View(activity);
  backdrop.background = new ColorDrawable(0xfff5f5f5 | 0);
  root.addView(backdrop, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

  const badge = new TextView(activity);
  badge.text = 'Corner';
  const badgeLp = new FrameLayoutParams(
    LayoutParams.WRAP_CONTENT,
    LayoutParams.WRAP_CONTENT,
    Gravity.BOTTOM | Gravity.END,
  );
  badgeLp.setMargins(24, 24, 24, 24);
  root.addView(badge, badgeLp);

  activity.setContentView(root);
});
```

## 对应的 Android API

`android.widget.FrameLayout`。

## 参见

- [`FrameLayoutParams`](frame-layout-params.md)
- [`Gravity`](gravity.md)
- [`ScrollView`](scroll-view.md)
- [`HorizontalScrollView`](horizontal-scroll-view.md)
- [用布局容器排版](../guides/layouts.md)
