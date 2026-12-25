---
type: reference
native: "android.view.WindowInsets#isVisible"
---

# `WindowInsets`：`isVisible()` 方法

**`isVisible()`** 方法说明拿到这份边衬的那一刻，某种系统窗口（状态栏、导航条、软键盘……）在不在屏幕上显示。

## 语法

```
isVisible(type)
```

### 参数

**`type`**

一个字符串，按 `String()` 转换，是下面的名字之一。名字和 `WindowInsets` 的几个属性一样：

| 名字 | 是什么 |
| --- | --- |
| `'statusBars'` | 状态栏：屏幕顶上显示时间、电量的一条 |
| `'navigationBars'` | 导航条：屏幕底下的返回、回桌面按钮或者手势横条 |
| `'systemBars'` | 状态栏、导航条和标题栏（窗口以可以拖动、改大小的桌面窗口显示时窗口顶上的一条）。三种都在显示时才是 `true` |
| `'ime'` | 软键盘 |
| `'displayCutout'` | 屏幕上的开孔、刘海 |
| `'systemGestures'` | 系统拿去做返回、回桌面手势的区域 |
| `'tappableElement'` | 系统栏上能点的区域 |

### 返回值

布尔值：显示着是 `true`，没有是 `false`。不管它和这个页面重不重叠。

### 异常

**`TypeError`**

- 没有参数：`Failed to execute 'isVisible' on 'WindowInsets': 1 argument required, but only 0 present.`
- 名字不在上面的表里：`Failed to execute 'isVisible' on 'WindowInsets': type has no value "status"; expected one of: systemBars / statusBars / navigationBars / displayCutout / ime / systemGestures / tappableElement`

## 说明

- `WindowInsets` 是快照，同一个对象上调几次结果都一样。栏藏起来、出来，键盘弹出、收起之后，页面派发 [`windowinsetschange`](../activity/windowinsetschange-event.md)，这时重新读 [`activity.windowInsets`](../activity/windowinsets.md) 才是新的结果。
- 用 [`hide()`](../window-insets-controller/hide.md) 藏起状态栏之后，`isVisible('statusBars')` 是 `false`；[`show()`](../window-insets-controller/show.md) 之后又是 `true`。
- 手机上 `isVisible('systemBars')` 读到 `false`，状态栏、导航条都显示着也一样（在 Pixel 6 上实测）：`'systemBars'` 包括标题栏，标题栏只有以桌面窗口显示的窗口才有。要知道状态栏、导航条在不在，分开问 `'statusBars'` 和 `'navigationBars'`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log(insets.isVisible('statusBars'), insets.isVisible('ime'));
  });
  activity.windowInsetsController.hide(['statusBars']);
});
```

**结果**：状态栏藏起来之后，控制台输出 `false false`。页面上有输入框时，点输入框弹出键盘，输出 `false true`。

## 对应的 Android API

`WindowInsets.isVisible(int typeMask)`。Java 传 `WindowInsets.Type` 的位掩码，掩码里的几种都显示着才返回 `true`；这里一次问一种，名字是 `WindowInsets.Type` 的方法名：`WindowInsets.Type.statusBars()` 写成 `'statusBars'`。

## 参见

- [`WindowInsets`](../window-insets.md)
- [`WindowInsetsController`](../window-insets-controller.md)：藏起、显示系统栏
