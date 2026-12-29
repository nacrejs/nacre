---
type: reference
native: "android.view.animation.AnticipateInterpolator#AnticipateInterpolator(float)"
---

# `AnticipateInterpolator()` 构造函数

**`AnticipateInterpolator()`** 构造函数创建一个 [`AnticipateInterpolator`](../anticipate-interpolator.md)。

## 语法

```
new AnticipateInterpolator()
new AnticipateInterpolator({ tension })
```

### 参数

**`options.tension`**

往回退多少：0 是不往回退，越大退得越多。不写是 `2`。按 `Number()` 转换。

options 写 `null` 或不写，都当成空的。

### 返回值

一个新的 `AnticipateInterpolator`。

### 异常

**`TypeError`**

- 参数不是对象，比如照 Java 的写法直接传一个数 `new AnticipateInterpolator(2)`：`Failed to construct 'AnticipateInterpolator': parameter 1 is not of type 'object'.`
- `tension` 不是有限的数：`tension: expected a finite number, got "x"`。

## 示例

```js
const windUp = new AnticipateInterpolator({ tension: 1 });
console.log(windUp.getInterpolation(0.25) < 0);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`new AnticipateInterpolator(float tension)`。Java 按位置传 `tension`；JS 写在 options 里，按位置传会抛 `TypeError`。

## 参见

- [`AnticipateInterpolator`](../anticipate-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
