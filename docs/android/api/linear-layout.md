---
type: reference
native: android.widget.LinearLayout
---

# `LinearLayout`

**`LinearLayout`** 是线性排布容器，把子视图依次排成单行（`'horizontal'`）或单列（`'vertical'`）。子视图的宽高、外边距、权重（`weight`）和对齐方式（`gravity`）通过 [`LinearLayoutParams`](linear-layout-params.md) 配置。

**继承关系**：[`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → `LinearLayout`

怎么用它按顺序排布和按比例分配剩余空间，见指南[用布局容器排版](../guides/layouts.md)。

## 构造函数

```js
new LinearLayout(activity)
```

- `activity`：[`Activity`](activity.md)。必传，传其他值或省略抛 `TypeError`。

## 实例属性

还继承 [`ViewGroup`](view-group.md) 与 [`View`](view.md) 的全部属性，例如 `childCount`、`clipChildren`、`layoutParams`。

| 属性 | 说明 |
| --- | --- |
| `orientation` | 排列方向：`'horizontal'`（水平，默认）或 `'vertical'`（竖直）；写入非法枚举值会记录警告并保持原值不变 |
| `gravity` | 容器内子视图的整体对齐方式位掩码，见 [`Gravity`](gravity.md) |

## 实例方法

继承 [`ViewGroup`](view-group.md) 与 [`View`](view.md) 的全部方法，例如 `addView(child, params)`、`removeView()`、`getChildAt()`。

## 事件

继承 [`ViewGroup`](view-group.md#事件) 与 [`View`](view.md#事件) 的全部事件。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const row = new LinearLayout(activity);
  row.orientation = 'horizontal';
  row.setPadding(32, 24, 32, 24);

  const label = new TextView(activity);
  label.text = 'Title';
  const labelLp = new LinearLayoutParams(0, LayoutParams.WRAP_CONTENT, 1);
  labelLp.gravity = Gravity.CENTER_VERTICAL;

  const badge = new View(activity);
  badge.background = new ColorDrawable(0xff1e88e5 | 0);
  const badgeLp = new LinearLayoutParams(48, 48);
  badgeLp.gravity = Gravity.CENTER_VERTICAL;

  row.addView(label, labelLp);
  row.addView(badge, badgeLp);
  activity.setContentView(row);
});
```

## 对应的 Android API

`android.widget.LinearLayout`。

## 参见

- [`LinearLayoutParams`](linear-layout-params.md)
- [`Gravity`](gravity.md)
- [`ViewGroup`](view-group.md)
- [用布局容器排版](../guides/layouts.md)
