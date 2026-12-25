---
type: reference
native: android.view.WindowInsetsAnimationController
---

# `WindowInsetsAnimationController`

**`WindowInsetsAnimationController`** 表示一次由 JS 逐帧控制的窗口边衬动画（比如跟着手指拖动软键盘）。它记录了完全显示和完全隐藏时的边界，允许每一帧改写当前的边衬、透明度和进度，并在最后收尾或被取消。

从 [`WindowInsetsController.controlWindowInsetsAnimation()`](window-insets-controller/controlwindowinsetsanimation.md) 返回的 `Promise` 拿到。

**继承关系**：[`EventTarget`](event-target.md) → `WindowInsetsAnimationController`

## 构造函数

不能用 `new` 创建。`new WindowInsetsAnimationController()` 抛 `TypeError: Illegal constructor: WindowInsetsAnimationController is created by the system, not by new`。

## 实例属性

所有属性都是只读的，赋值会抛 `TypeError`。长度单位都是 dp。

| 属性 | 说明 |
| --- | --- |
| [`types`](window-insets-animation-controller/types.md) <small>只读</small> | 这一次控制的是哪几类边衬，冻结数组 |
| [`shownStateInsets`](window-insets-animation-controller/shownstateinsets.md) <small>只读</small> | 完全显示时的边衬（[`Insets`](insets.md)） |
| [`hiddenStateInsets`](window-insets-animation-controller/hiddenstateinsets.md) <small>只读</small> | 完全隐藏时的边衬（[`Insets`](insets.md)） |
| [`currentInsets`](window-insets-animation-controller/currentinsets.md) <small>只读</small> | 当前的边衬（[`Insets`](insets.md)） |
| [`currentAlpha`](window-insets-animation-controller/currentalpha.md) <small>只读</small> | 当前的不透明度，0 到 1 |
| [`currentFraction`](window-insets-animation-controller/currentfraction.md) <small>只读</small> | 当前的动画进度，0 到 1 |
| [`isReady`](window-insets-animation-controller/isready.md) <small>只读</small> | 是否还在可控制状态（未结束且未取消） |
| [`isFinished`](window-insets-animation-controller/isfinished.md) <small>只读</small> | 是否已通过 `finish()` 结束 |
| [`isCancelled`](window-insets-animation-controller/iscancelled.md) <small>只读</small> | 是否已被取消 |
| [`hasZeroInsetsException`](window-insets-animation-controller/haszeroinsetsexception.md) <small>只读</small> | 显示与隐藏边衬都为 0 时是否仍获得了控制权 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`setInsetsAndAlpha()`](window-insets-animation-controller/setinsetsandalpha.md) | 更新当前边衬、不透明度和进度 |
| [`finish()`](window-insets-animation-controller/finish.md) | 结束控制，停在显示或隐藏状态 |

## 事件

| 事件 | 什么时候派发 |
| --- | --- |
| [`finish`](window-insets-animation-controller/finish-event.md) | 调用 `finish()` 结束之后 |
| [`cancel`](window-insets-animation-controller/cancel-event.md) | 被系统或 `AbortSignal` 取消之后 |

## 示例

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
  ctrl.addEventListener('finish', () => { console.log('动画结束'); });
  ctrl.setInsetsAndAlpha({ bottom: ctrl.shownStateInsets.bottom / 2 }, 0.5, 0.5);
  ctrl.finish(true);
});
```

**结果**：把软键盘移到一半高度、半透明，随后完成到显示状态并输出 `动画结束`。

## 对应的 Android API

`android.view.WindowInsetsAnimationController`。其中的 `Insets` 在 Java 里是像素，在 JS 里已按页面密度换算成 dp。

## 参见

- [`WindowInsetsController.controlWindowInsetsAnimation()`](window-insets-controller/controlwindowinsetsanimation.md)
- [`WindowInsetsAnimation`](window-insets-animation.md)：系统驱动动画的只读事件对象
