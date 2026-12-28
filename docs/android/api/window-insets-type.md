---
type: reference
native: android.view.WindowInsets.Type
---

# `WindowInsetsType`

**`WindowInsetsType`** 提供用于标识各类系统窗口边衬（状态栏、导航条、软键盘、刘海等）的位掩码常量方法。返回的整数掩码可用按位或 `|` 组合，传给 [`WindowInsets`](window-insets.md) 的 `getInsets()`、`getInsetsIgnoringVisibility()`、`isVisible()`，以及 [`WindowInsetsController`](window-insets-controller.md) 的 `show()`、`hide()`。

**继承关系**：`WindowInsetsType` 不继承其他类。

## 构造函数

不能用 `new` 创建。`new WindowInsetsType()` 抛 `TypeError`，请直接调用静态方法。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `WindowInsetsType.systemBars()` | 状态栏、导航条和标题栏的组合掩码 |
| `WindowInsetsType.statusBars()` | 状态栏掩码 |
| `WindowInsetsType.navigationBars()` | 导航条掩码 |
| `WindowInsetsType.captionBar()` | 标题栏（自由窗口模式下顶部栏）掩码 |
| `WindowInsetsType.ime()` | 软键盘（输入法）掩码 |
| `WindowInsetsType.displayCutout()` | 刘海与摄像头开孔区域掩码 |
| `WindowInsetsType.systemGestures()` | 系统边缘手势识别区域掩码 |
| `WindowInsetsType.mandatorySystemGestures()` | 不可被应用手势覆盖的强制系统手势区域掩码 |
| `WindowInsetsType.systemOverlays()` | 系统覆盖层掩码 |
| `WindowInsetsType.tappableElement()` | 系统栏上可点击元素区域掩码 |

## 示例

```js
const mask = WindowInsetsType.systemBars() | WindowInsetsType.displayCutout();

root.addEventListener('insetschange', (e) => {
  const safe = e.insets.getInsets(mask);
  root.setPadding(safe.left, safe.top, safe.right, safe.bottom);
});
```

## 对应的 Android API

`android.view.WindowInsets.Type`。

## 参见

- [`WindowInsets`](window-insets.md)
- [`WindowInsetsController`](window-insets-controller.md)
- [`WindowInsetsAnimation`](window-insets-animation.md)：`typeMask`
- [避开系统栏和刘海](../guides/window-insets.md)
