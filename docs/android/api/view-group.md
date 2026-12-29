---
type: reference
native: android.view.ViewGroup
---

# `ViewGroup`

**`ViewGroup`** 是可包含子视图的容器基类，负责子视图树管理（添加、移除、查询数量与按索引读取）以及容器级裁剪与触摸拦截规则。

`ViewGroup` 为抽象类，不能直接 `new`。请实例化具体的容器子类：[`LinearLayout`](linear-layout.md)、[`FrameLayout`](frame-layout.md)、[`ConstraintLayout`](constraint-layout.md)、[`ScrollView`](scroll-view.md)、[`HorizontalScrollView`](horizontal-scroll-view.md) 或 [`RecyclerView`](recycler-view.md)。

**继承关系**：[`EventTarget`](event-target.md) → [`View`](view.md) → `ViewGroup`

如何使用各类布局容器排布子视图，见指南[用布局容器排版](../guides/layouts.md)。

## 构造函数

不可直接构造。调用 `new ViewGroup()`（或直接继承 `ViewGroup` 后实例化）会抛出 `TypeError`。

## 实例属性

继承 [`View`](view.md) 的全部属性，例如 `layoutParams`、`visibility`、`alpha`。

| 属性 | 说明 |
| --- | --- |
| `childCount` <small>只读</small> | 当前直接子视图的数量 |
| `clipChildren` | 子视图超出自身边界时是否裁切，默认跟随原生行为 |
| `clipToPadding` | 子视图是否允许绘制到容器内边距区域，默认跟随原生行为 |
| `touchIntercept` | 触摸拦截策略：`'none'`、`'always'`、`'vertical'`、`'horizontal'` 或 `'drag'` |

## 实例方法

继承 [`View`](view.md) 的全部方法。

| 方法 | 说明 |
| --- | --- |
| `addView(child)` | 在末尾添加一个子视图 |
| `addView(child, index)` | 在指定 `index` 位置插入一个子视图 |
| `addView(child, params)` | 在末尾添加子视图并应用指定 [`LayoutParams`](layout-params.md) |
| `addView(child, index, params)` | 在指定 `index` 插入子视图并应用指定 [`LayoutParams`](layout-params.md) |
| `getChildAt(index)` | 返回指定索引处的子视图 [`View`](view.md) |
| `removeView(view)` | 移除指定的子视图 |
| `removeAllViews()` | 移除全部子视图 |

## 事件

继承 [`View`](view.md#事件) 的全部事件，并增加以下拦截事件：

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `touchintercept` | [`TouchInterceptEvent`](touch-intercept-event.md) | 触摸事件即将分发给子视图前**同步**派发，调 `event.preventDefault()` 可拦截该手势 |

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  root.clipChildren = false;

  const first = new TextView(activity);
  first.text = 'First';
  const second = new TextView(activity);
  second.text = 'Second';

  root.addView(second);
  root.addView(first, 0);
  console.log(root.childCount, root.getChildAt(0) === first);

  activity.setContentView(root);
});
```

## 对应的 Android API

`android.view.ViewGroup`。

## 参见

- [`View`](view.md)
- [`LinearLayout`](linear-layout.md)
- [`FrameLayout`](frame-layout.md)
- [`ConstraintLayout`](constraint-layout.md)
- [`LayoutParams`](layout-params.md)
- [`TouchInterceptEvent`](touch-intercept-event.md)
