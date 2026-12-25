---
type: reference
native: "android.animation.ValueAnimator#registerDurationScaleChangeListener"
---

# `Application`：`animatordurationscalechange` 事件

**`animatordurationscalechange`** 事件在系统的动画时长缩放变了时派发。新的值读 [`application.animatorDurationScale`](animatordurationscale.md)。

## 语法

```
application.addEventListener('animatordurationscalechange', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是 `application`，不能取消，不带别的数据。

## 什么时候派发

- 用户在开发者选项里改了「动画程序时长缩放」，或者在无障碍设置里开关了「移除动画」。
- 值真的变了才派发，改成和原来一样的值不派发。
- 在稍后派发。监听器里读 `animatorDurationScale` 已经是新的值。
- 没有页面时也派发。

## 示例

```js
application.addEventListener('animatordurationscalechange', () => {
  console.log('动画时长缩放变成了', application.animatorDurationScale);
});
```

**效果**：用户打开「移除动画」时，控制台输出 `动画时长缩放变成了 0`；关掉时输出 `动画时长缩放变成了 1`。

## 对应的 Android API

`ValueAnimator.registerDurationScaleChangeListener()`（Android 13 起），或者对 `Settings.Global.ANIMATOR_DURATION_SCALE` 注册 `ContentObserver`。JS 里两种版本都用这个事件。

## 参见

- [`animatorDurationScale`](animatordurationscale.md)
