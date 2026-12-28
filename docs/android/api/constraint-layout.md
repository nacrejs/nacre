---
type: reference
native: androidx.constraintlayout.widget.ConstraintLayout
---

# `ConstraintLayout`

**`ConstraintLayout`** 是 AndroidX 约束布局容器，通过给子视图设置 [`ConstraintLayoutParams`](constraint-layout-params.md) 建立与父容器或同级视图之间的边对齐、居中偏移、链式分布、宽高比及圆形定位约束，从而在扁平层级中完成复杂排版。

使用视图间引用约束时，需先用 [`View.generateViewId()`](view.md#静态方法) 为目标视图分配唯一整数 `id`。

**继承关系**：[`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → `ConstraintLayout`

怎么用约束排版，见指南[用布局容器排版](../guides/layouts.md)。

## 构造函数

```js
new ConstraintLayout(activity)
```

- `activity`：[`Activity`](activity.md)。必传，传其他值或省略抛 `TypeError`。

## 实例属性

还继承 [`ViewGroup`](view-group.md) 与 [`View`](view.md) 的全部属性。

| 属性 | 说明 |
| --- | --- |
| `minWidth` | 最小宽度（`px`） |
| `minHeight` | 最小高度（`px`） |
| `maxWidth` | 最大宽度（`px`） |
| `maxHeight` | 最大高度（`px`） |
| `optimizationLevel` | 约束求解器的优化级别整数位掩码 |

## 实例方法

还继承 [`ViewGroup`](view-group.md) 与 [`View`](view.md) 的全部方法。

| 方法 | 说明 |
| --- | --- |
| `getViewById(id)` | 按整数 `id` 查找子视图，返回对应的 [`View`](view.md)（及其精确子类实例）或 `null` |

## 事件

继承 [`ViewGroup`](view-group.md#事件) 与 [`View`](view.md#事件) 的全部事件。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const cl = new ConstraintLayout(activity);
  cl.minHeight = 200;

  const idA = View.generateViewId();
  const anchor = new TextView(activity);
  anchor.id = idA;
  anchor.text = 'Anchor';
  const lpA = new ConstraintLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  lpA.topToTop = ConstraintLayoutParams.PARENT_ID;
  lpA.startToStart = ConstraintLayoutParams.PARENT_ID;
  cl.addView(anchor, lpA);

  const follower = new TextView(activity);
  follower.text = 'Follower';
  const lpB = new ConstraintLayoutParams(0, LayoutParams.WRAP_CONTENT);
  lpB.topToBottom = idA;
  lpB.startToStart = idA;
  lpB.endToEnd = ConstraintLayoutParams.PARENT_ID;
  lpB.horizontalBias = 0.25;
  lpB.validate();
  cl.addView(follower, lpB);

  activity.setContentView(cl);
});
```

## 对应的 Android API

`androidx.constraintlayout.widget.ConstraintLayout`。

## 参见

- [`ConstraintLayoutParams`](constraint-layout-params.md)
- [`View`](view.md)
- [`ViewGroup`](view-group.md)
- [用布局容器排版](../guides/layouts.md)
