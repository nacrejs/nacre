---
type: reference
native: android.view.ViewGroup
status: partial
---

# `ViewGroup`

**`ViewGroup`** 是能放任意多个子视图的容器的基类。它管子视图的树：加、拿掉、排顺序；子视图摆在哪由具体的子类决定。

`ViewGroup` 不能直接 `new`，用它的子类：

| 子类 | 怎么摆子视图 |
| --- | --- |
| [`LinearLayout`](linear-layout.md) | 排成一行或一列 |
| [`FrameLayout`](frame-layout.md) | 叠在一起，每个按自己的 `layout.gravity` 靠边 |
| [`ConstraintLayout`](constraint-layout.md) | 按约束，对齐容器或别的子视图的边 |

[`ScrollView`](scroll-view.md)、[`HorizontalScrollView`](horizontal-scroll-view.md) 只放一份内容，[`RecyclerView`](recycler-view.md) 的子视图由系统加减，它们不是 `ViewGroup`，没有 `addView()`。

子视图的树记在 JS 里：自由的容器之间也能搭树，`children` 和 `parent` 随时读得到；容器放进页面时，整棵树一起放进去。见[原生类](native-classes.md#树记在-js-里)。

**继承关系**：`EventTarget` → [`View`](view.md) → `ViewGroup`

怎么用这三种容器排版，见指南[用布局容器排版](../guides/layouts.md)。

## 构造函数

没有。`new ViewGroup()` 抛 `TypeError`：

```
Illegal constructor: ViewGroup is abstract and cannot be constructed; extend a concrete class such as LinearLayout
```

JS 的类直接继承 `ViewGroup`（`class MyGroup extends ViewGroup {}`），`new` 的时候一样抛。要做自己的容器，继承 `LinearLayout`、`FrameLayout` 或 `ConstraintLayout`。

## 实例属性

还继承 [`View`](view.md) 的属性，比如 `layout`、内边距、`background`。

| 属性 | 说明 |
| --- | --- |
| [`children`](view-group/children.md) <small>只读</small> | 全部子视图，冻结的数组 |
| [`clipChildren`](view-group/clipchildren.md) | 子视图超出容器的部分画不画 |
| [`clipToPadding`](view-group/cliptopadding.md) | 子视图画不画进容器的内边距 |
| [`touchIntercept`](view-group/touchintercept.md) | 父容器按什么条件从子视图手里拦截触摸 |

## 实例方法

还继承 [`View`](view.md) 的方法，比如 `measure()`、`animate()`。

| 方法 | 说明 |
| --- | --- |
| [`addView()`](view-group/addview.md) | 加一个子视图，或者挪它的位置 |
| [`removeView()`](view-group/removeview.md) | 拿掉一个子视图 |
| [`removeAllViews()`](view-group/removeallviews.md) | 拿掉全部子视图 |

## 事件

除继承自 [`View`](view.md#事件) 的事件（比如 `click`、`layoutchange`）外，还有一个在分发给子视图前询问是否拦截的事件：

| 事件 | 说明 |
| --- | --- |
| [`touchintercept`](view-group/touchintercept-event.md) | 触摸将要发给子视图之前同步派发，调 `preventDefault()` 拦截 |

## 树的规则

- 一个视图同一时刻只有一个父视图。把它加到别的容器下是挪过去，不用先拿掉。
- 不能成环：把容器自己或它的祖先加进它，抛 `HierarchyRequestError`。
- 拿掉不是自己子视图的视图，抛 `NotFoundError`。
- 容器在页面上时，加进来的视图当场放进同一个页面；拿掉的视图从页面上拿下来，变回自由的。状态和监听器都留着。
- 视图从一个容器挪到另一个，它的 [`layout`](view/layout.md) 跟着走：写过的字段带过去，由新的父视图读；没写过的宽高换成新父视图的默认值。

## 示例

```js
const screen = new LinearLayout();
screen.orientation = 'vertical';
const header = new FrameLayout();
const body = new LinearLayout();
screen.addView(header);
screen.addView(body);
const title = new TextView();
title.text = '设置';
header.addView(title);
console.log(screen.children.length, title.parent === header, title.activity);
```

**结果**：控制台输出 `2 true null`：树搭好了，但还没放进页面，所以 `title.activity` 是 `null`。

```js
class Toolbar extends LinearLayout {
  /** @param {string} title */
  constructor(title) {
    super();
    this.paddingStart = 16;
    this.paddingEnd = 16;
    const label = new TextView();
    label.text = title;
    label.layout = { width: 0, height: 'wrapContent', weight: 1 };
    this.addView(label);
  }

  /** @param {View} action */
  addAction(action) {
    this.addView(action);
  }
}
const toolbar = new Toolbar('设置');
toolbar.addAction(new View());
console.log(toolbar.children.length, toolbar instanceof ViewGroup);
```

**结果**：控制台输出 `2 true`：标题加一个按钮。JS 的类继承 `LinearLayout`，把一组视图包成自己的容器。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `group.addView(child)` | `group.addView(child)` |
| `group.addView(child, 0)` | `group.addView(child, { index: 0 })` |
| `group.addView(child, params)` | `child.layout = { … }; group.addView(child)` |
| `group.removeView(child)` | `group.removeView(child)` |
| `group.removeViewAt(i)` | `group.removeView(group.children[i])` |
| `group.removeAllViews()` | `group.removeAllViews()` |
| `group.getChildCount()` | `group.children.length` |
| `group.getChildAt(i)` | `group.children[i]` |
| `group.indexOfChild(child)` | `group.children.indexOf(child)` |
| `group.setClipChildren(false)` | `group.clipChildren = false` |

- Java 加一个已经有父视图的视图抛 `IllegalStateException`；这里直接挪过来。
- Java 拿掉一个不是子视图的视图什么都不做；这里抛 `NotFoundError`。
- Java 可以继承 `ViewGroup`、覆写 `onMeasure()`、`onLayout()` 写自己的排版；这里继承只在 JS 这一层，系统不会调 JS 覆写的方法，见[原生类](native-classes.md#继承)。

## 参见

- [`View`](view.md)：继承来的成员
- [用布局容器排版](../guides/layouts.md)
- [在屏幕上摆放视图](../guides/views.md)：搭树、放进页面、拿下来
- [原生类](native-classes.md#继承)：JS 的类继承原生类
