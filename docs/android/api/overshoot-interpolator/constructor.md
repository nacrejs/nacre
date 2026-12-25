---
type: reference
native: "android.view.animation.OvershootInterpolator#OvershootInterpolator(float)"
---

# `OvershootInterpolator()` 构造函数

**`OvershootInterpolator()`** 构造函数创建一个 [`OvershootInterpolator`](../overshoot-interpolator.md)。

## 语法

```
new OvershootInterpolator()
new OvershootInterpolator({ tension })
```

### 参数

**`options.tension`**

冲过终点多少：0 是不冲过头，越大冲得越远。不写是 `2`。按 `Number()` 转换。

options 写 `null` 或不写，都当成空的。

### 返回值

一个新的 `OvershootInterpolator`。

### 异常

**`TypeError`**

- 参数不是对象，比如照 Java 的写法直接传一个数 `new OvershootInterpolator(2)`：`Failed to construct 'OvershootInterpolator': parameter 1 is not of type 'object'.`
- `tension` 不是有限的数：`Failed to construct 'OvershootInterpolator': expected a finite number, got "x"`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const badge = new TextView();
  badge.text = '新';
  badge.scaleX = 0;
  badge.scaleY = 0;
  e.activity.contentView = badge;
  badge.animate({ scaleX: 1, scaleY: 1 }, { duration: 400, interpolator: new OvershootInterpolator({ tension: 3 }) });
});
```

**效果**：页面出现后，「新」从看不见放大，先长得比原大小稍大，再缩回原大小。

## 对应的 Android API

`new OvershootInterpolator(float tension)`。Java 按位置传 `tension`；JS 写在 options 里，按位置传会抛 `TypeError`。

## 参见

- [`OvershootInterpolator`](../overshoot-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
