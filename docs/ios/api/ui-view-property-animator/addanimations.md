---
type: reference
native: "-[UIViewPropertyAnimator addAnimations:delayFactor:]"
---

# `UIViewPropertyAnimator`：`addAnimations()` 方法

**`addAnimations()`** 方法给动画再加一个 `animations` 函数，在里面改视图的属性。

## 语法

```
addAnimations(animation[, { delayFactor }])
```

### 参数

**`animation`**

函数，没有参数，返回值不用。

**`options.delayFactor`**

可选，0 到 1 的比例。这个函数里的改动在动画开始 `delayFactor × duration` 秒后才开始，用剩下的 `(1 - delayFactor) × duration` 秒走完。不给时是 0。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

| 情况 | 报错 |
| --- | --- |
| `animation` 不是函数 | `addAnimations: animation must be a function, got 5` |
| `delayFactor` 转不出有限的数 | `delayFactor must be a finite number, got "x"` |

**`RangeError`**

`delayFactor` 不在 0 到 1 之间：`delayFactor must be between 0 and 1, got 2`（实测）。

动画已经在走时，函数里抛出的异常原样抛给调用方。系统拒绝这次调用时抛 [`DOMException`](../dom-exception.md)，`name` 是 `'InvalidStateError'`，信息是 `addAnimations: the system refused (…)`。

## 说明

- 动画还没开始时，函数**先存着，不执行**（实测）。动画开始时，所有存着的函数按加的顺序执行（实测）。
- 动画已经在走时加，函数在这次调用里当场执行（实测），里面的改动从视图此刻的样子开始带动画。
- 动画结束之后，执行过的函数不再保留。要再播一次，先加新的函数，再调 [`startAnimation()`](startanimation.md)：新函数在那次调用里执行，播完时同一个 `finish` 监听器再收到一次（实测）。

## 示例

```js
const title = new UIView();
const subtitle = new UIView();
const animator = new UIViewPropertyAnimator(0.6);
animator.addAnimations(() => { title.alpha = 1; });
animator.addAnimations(() => { subtitle.alpha = 1; }, { delayFactor: 0.5 });
animator.startAnimation();
```

**效果**：`title` 在 0.6 秒里淡入；`subtitle` 等 0.3 秒，再用 0.3 秒淡入。

## 对应的 iOS API

`-[UIViewImplicitlyAnimating addAnimations:]` 和 `-[UIViewImplicitlyAnimating addAnimations:delayFactor:]`，在 JS 里是同一个方法，`delayFactor` 放在 options 里。

## 参见

- [`animations` 什么时候执行](../ui-view-property-animator.md#animations-什么时候执行)
