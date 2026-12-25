---
type: reference
native: "android.view.WindowInsetsController#setSystemBarsAppearance"
---

# `WindowInsetsController`：`systemBarsAppearance` 属性

**`systemBarsAppearance`** 属性是系统栏的外观：栏上的图标用深色还是浅色。页面的背景是浅色时，状态栏的时间、电量图标要用深色才看得清。

## 值

一个数组，放下面这些名字里要打开的几个；没放进去的就是关着的：

| 名字 | 打开时的效果 |
| --- | --- |
| `'lightStatusBars'` | 状态栏的图标用深色，配浅色的背景。关着时用浅色 |
| `'lightNavigationBars'` | 导航条的按钮或手势横条用深色，配浅色的背景。关着时用浅色 |
| `'lightCaptionBars'` | 标题栏（窗口以可以拖动、改大小的桌面窗口显示时窗口顶上的一条）的图标用深色。Android 15 起才有 |
| `'transparentCaptionBarBackground'` | 标题栏的背景透明。Android 15 起才有 |

- 可读：是。读出的是一个冻结的数组，改它抛 `TypeError`。
- 可写：是。写一个数组，数组里的每一项按 `String()` 转换，重复的名字只算一次。写空数组 `[]` 把它们全关掉。
- 默认值：系统按页面的主题给的，运行时不改它。在 Pixel 6（Android 17）上读到 `['lightNavigationBars']`。
- 只有 JS 自己会改它，所以没有变化事件。
- 页面销毁之后照样能读能写，读回最后写进去的值，但不再起作用。

### 写错时

数组里有一个名字不认识时，不抛异常。控制台输出一条警告，列出全部可用的名字，整次赋值不生效，原来的值不变：

```
[Nacre] systemBarsAppearance has no value "dark"; expected one of: lightStatusBars / lightNavigationBars / transparentCaptionBarBackground / lightCaptionBars, ignored
```

Android 14 及以前，警告里列出的只有 `lightStatusBars / lightNavigationBars`，写后两个名字也是写错。

写的不是数组（字符串也不行），抛 `TypeError`，值不变：

```
TypeError: systemBarsAppearance: expected an array of names, got "lightStatusBars"
```

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new FrameLayout();
  page.background = new ColorDrawable('#ffffff');
  activity.contentView = page;

  const controller = activity.windowInsetsController;
  controller.systemBarsAppearance = ['lightStatusBars', 'lightNavigationBars'];
  console.log(controller.systemBarsAppearance.join(','));
});
```

**效果**

- 控制台输出 `lightStatusBars,lightNavigationBars`。
- 白色背景上，状态栏的图标和导航条是深色的。

## 对应的 Android API

`WindowInsetsController.setSystemBarsAppearance(int appearance, int mask)`、`getSystemBarsAppearance()`，合成了一个可读写的属性。Java 用 `APPEARANCE_*` 的位掩码，用 `mask` 指定改哪几位；这里写的数组是要打开的全部名字，表里的四个名字每次都一起设，没写的关掉。取值是 `APPEARANCE_*` 去掉前缀：`APPEARANCE_LIGHT_STATUS_BARS` 写成 `'lightStatusBars'`。

## 参见

- [`WindowInsetsController`](../window-insets-controller.md)
- [`systemBarsBehavior`](systembarsbehavior.md)
