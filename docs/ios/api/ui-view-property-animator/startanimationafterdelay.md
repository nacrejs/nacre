---
type: reference
native: "-[UIViewPropertyAnimator startAnimationAfterDelay:]"
---

# `UIViewPropertyAnimator`：`startAnimationAfterDelay()` 方法

**`startAnimationAfterDelay()`** 方法让动画等一段时间再开始。

## 语法

```
startAnimationAfterDelay(delay)
```

### 参数

**`delay`**

等多久，单位是秒。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

`delay` 转不出有限的数：`delay must be a finite number, got "abc"`。

**`RangeError`**

`delay` 是负数：`delay must not be negative, got -1`（实测）。

`animations` 里抛出的异常原样抛给调用方。系统拒绝这次调用时抛 [`DOMException`](../dom-exception.md)，`name` 是 `'InvalidStateError'`，信息是 `startAnimationAfterDelay: the system refused (…)`。

## 说明

- 调用之后 [`state`](state.md) 马上是 `'active'`，[`delay`](delay.md) 读出这次给的延迟（实测）。
- 等完之后动画照常播，播完派发 [`finish`](finish-event.md)，`state` 回到 `'inactive'`（实测）。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.2, {
  animations() { box.alpha = 0.5; },
});
animator.addEventListener('finish', () => {
  console.log('播完了');
});
animator.startAnimationAfterDelay(0.2);
console.log(animator.state, animator.delay);
```

**结果**：先输出 `active 0.2`，约 0.4 秒后输出 `播完了`。

## 对应的 iOS API

`-[UIViewPropertyAnimator startAnimationAfterDelay:]`。

## 参见

- [`startAnimation()`](startanimation.md)
- [`delay`](delay.md)
