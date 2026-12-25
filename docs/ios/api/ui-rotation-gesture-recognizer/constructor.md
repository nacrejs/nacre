---
type: reference
native: "-[UIRotationGestureRecognizer init]"
---

# `UIRotationGestureRecognizer()` 构造函数

**`UIRotationGestureRecognizer()`** 构造函数创建一个旋转识别器：两根手指绕着彼此转动时认出。

## 语法

```
new UIRotationGestureRecognizer()
```

### 参数

无。

### 返回值

新建的 `UIRotationGestureRecognizer`。[`rotation`](rotation.md) 是 0，[`velocity`](velocity.md) 是 0，没有加到任何视图上。

### 异常

无。

## 说明

可以用 `class … extends UIRotationGestureRecognizer` 继承，系统不调用子类覆写的方法，见[继承原生类](../native-classes.md#继承原生类)。

## 示例

```js
const card = new UIView();
const twist = new UIRotationGestureRecognizer();
twist.addEventListener('changed', (e) => {
  const { rotation } = e;
  console.log(rotation);
});
card.addGestureRecognizer(twist);
```

**效果**：两根手指在 `card` 上转动，控制台输出转过的角度，单位是弧度（已在真机 iPhone 14、iOS 27.2.1 上用真实触摸核对过）。

## 对应的 iOS API

`[[UIRotationGestureRecognizer alloc] init]`。原生用 `initWithTarget:action:` 同时登记回调，这里先创建，再用 [`addEventListener()`](../ui-gesture-recognizer/addeventlistener.md) 监听。

## 参见

- [响应手势](../../guides/gestures.md#两指旋转)
