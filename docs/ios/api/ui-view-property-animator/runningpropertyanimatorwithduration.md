---
type: reference
native: "+[UIViewPropertyAnimator runningPropertyAnimatorWithDuration:delay:options:animations:completion:]"
---

# `UIViewPropertyAnimator.runningPropertyAnimatorWithDuration()` 静态方法

**`UIViewPropertyAnimator.runningPropertyAnimatorWithDuration()`** 静态方法创建一个动画并马上开始，返回这个动画。

## 语法

```
UIViewPropertyAnimator.runningPropertyAnimatorWithDuration(duration, { animations[, delay][, options] })
```

### 参数

**`duration`**

动画的时长，单位是秒。

**`options.animations`**

函数，必填。在这次调用里当场执行（实测），在里面改视图的属性。

**`options.delay`**

开始之前等多久，单位是秒。可省略，默认 0。

**`options.options`**

速度曲线和别的选项，字符串数组。可省略。取值和 [`UIView.animateWithDuration()`](../ui-view/animatewithduration.md) 的 `options` 相同，比如 `['curveEaseOut', 'allowUserInteraction']`。

### 返回值

已经开始的 `UIViewPropertyAnimator`，[`isRunning`](isrunning.md) 是 `true`（实测）。返回的动画和用构造函数建的一样，可以暂停、拖动、反向；结束时派发 [`finish`](finish-event.md)（实测）。

### 异常

**`TypeError`**

| 情况 | 报错 |
| --- | --- |
| 没给 `animations`，或者它不是函数 | `UIViewPropertyAnimator.runningPropertyAnimatorWithDuration: animations must be a function` |
| `duration` 或 `delay` 转不出有限的数 | `duration must be a finite number, got "abc"` |
| `options.options` 不是数组 | `options must be an array of option names` |
| `options.options` 里有不认识的名字 | `options has no value "bounce"; expected one of: …`，后面列出全部取值 |

**`RangeError`**

`duration` 或 `delay` 是负数：`duration must not be negative, got -1`。

`animations` 里抛出的异常原样抛给调用方（实测）。这时动画照样开始了，只是调用方拿不到它。

## 说明

在另一个动画的 `animations` 里调它时，它沿用外层动画的时长、速度曲线和别的选项，除非 `options.options` 里写了 `'overrideInheritedDuration'` 这类选项。

## 示例

```js
const toast = new UIView();
toast.alpha = 0;
const animator = UIViewPropertyAnimator.runningPropertyAnimatorWithDuration(0.25, {
  options: ['curveEaseOut'],
  animations() { toast.alpha = 1; },
});
console.log(animator.isRunning);
```

**效果**：控制台输出 `true`，`toast` 在 0.25 秒里淡入。

## 对应的 iOS API

`+[UIViewPropertyAnimator runningPropertyAnimatorWithDuration:delay:options:animations:completion:]`。`completion:` 换成返回的动画上的 [`finish`](finish-event.md) 事件。

## 参见

- [`UIViewPropertyAnimator()`](constructor.md)：建好之后自己决定什么时候开始
