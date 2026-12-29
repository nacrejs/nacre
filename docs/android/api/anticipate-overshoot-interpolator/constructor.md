---
type: reference
native: "android.view.animation.AnticipateOvershootInterpolator#AnticipateOvershootInterpolator(float, float)"
---

# `AnticipateOvershootInterpolator()` 构造函数

**`AnticipateOvershootInterpolator()`** 构造函数创建一个 [`AnticipateOvershootInterpolator`](../anticipate-overshoot-interpolator.md)。

## 语法

```
new AnticipateOvershootInterpolator()
new AnticipateOvershootInterpolator({ tension, extraTension })
```

### 参数

**`options.tension`**

往回退和冲过头多少。不写是 `2`。按 `Number()` 转换。

**`options.extraTension`**

乘在 `tension` 上的倍数。不写是 `1.5`。按 `Number()` 转换。

options 写 `null` 或不写，都当成空的。

### 返回值

一个新的 `AnticipateOvershootInterpolator`。

### 异常

**`TypeError`**

- 参数不是对象，比如照 Java 的写法传 `new AnticipateOvershootInterpolator(2, 1.5)`：`Failed to construct 'AnticipateOvershootInterpolator': parameter 1 is not of type 'object'.`
- `tension` 或 `extraTension` 不是有限的数：`tension: expected a finite number, got "x"`。

## 示例

```js
const a = new AnticipateOvershootInterpolator({ tension: 2 });
const b = new AnticipateOvershootInterpolator();
console.log(a.getInterpolation(0.3) === b.getInterpolation(0.3));
```

**结果**：控制台输出 `true`：只给 `tension` 时，`extraTension` 用默认的 1.5。

## 对应的 Android API

`new AnticipateOvershootInterpolator(float tension, float extraTension)`。Java 按位置传；JS 写在 options 里，按位置传会抛 `TypeError`。

## 参见

- [`AnticipateOvershootInterpolator`](../anticipate-overshoot-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
