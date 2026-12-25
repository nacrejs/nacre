---
type: reference
native: "android.view.WindowInsetsAnimation#getTypeMask"
---

# `WindowInsetsAnimation`：`types` 属性

**`types`** 只读属性是这一次动画里在动的是哪几类边衬，比如键盘弹出时是 `['ime']`。

## 值

冻结的字符串数组。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。数组是冻结的，不能改里面的元素。
- 同一次动画从头到尾不变。
- 元素是下表里的名字，按表里的顺序排列：

| 名字 | 哪一类边衬 |
| --- | --- |
| `'statusBars'` | 状态栏 |
| `'navigationBars'` | 导航条 |
| `'captionBar'` | 窗口的标题栏 |
| `'ime'` | 软键盘 |
| `'systemGestures'` | 系统拿来认手势的区域 |
| `'mandatorySystemGestures'` | 系统必定拿来认手势的区域 |
| `'tappableElement'` | 系统栏上能点的区域 |
| `'displayCutout'` | 摄像头开孔 |
| `'systemOverlays'` | 系统盖在 App 上面显示的东西。从 Android 14 起才有 |

在 Pixel 6（Android 17，Gboard）上，键盘弹出、收起、转屏时的动画，`types` 都是 `['ime']`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    const animation = ev.animation;
    if (animation === null) return;
    if (animation.types.includes('ime')) console.log('键盘的动画开始了');
  });
});
```

**结果**：页面上有输入框时，点输入框弹出键盘，输出 `键盘的动画开始了`；收起键盘时也输出一次。

## 对应的 Android API

`WindowInsetsAnimation.getTypeMask()`。Java 返回 `WindowInsets.Type` 的位掩码，这里是名字的数组，名字就是 `WindowInsets.Type` 里的方法名。

## 参见

- [`WindowInsetsAnimation`](../window-insets-animation.md)
- [`WindowInsets`](../window-insets.md)
