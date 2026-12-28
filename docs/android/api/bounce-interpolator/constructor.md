---
type: reference
native: "android.view.animation.BounceInterpolator#BounceInterpolator()"
---

# `BounceInterpolator()` 构造函数

**`BounceInterpolator()`** 构造函数创建一个 [`BounceInterpolator`](../bounce-interpolator.md)。

## 语法

```
new BounceInterpolator()
```

### 参数

无。

### 返回值

一个新的 `BounceInterpolator`。

### 异常

无。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const ball = new TextView(e.activity);
  ball.text = '●';
  ball.setTextSize(0, 80);
  ball.translationY = -300;
  e.activity.setContentView(ball);
  ball.animate({ translationY: 0 }, { duration: 800, interpolator: new BounceInterpolator() });
});
```

**效果**：页面出现后，`●` 从上方 300 px 处落下，到位置上弹几下停住。

## 对应的 Android API

`new BounceInterpolator()`。

## 参见

- [`BounceInterpolator`](../bounce-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
