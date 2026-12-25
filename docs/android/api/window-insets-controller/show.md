---
type: reference
native: "android.view.WindowInsetsController#show"
---

# `WindowInsetsController`：`show()` 方法

**`show()`** 方法把藏起来的系统栏显示出来，或者弹出软键盘。

## 语法

```
show(types)
```

### 参数

**`types`**

一个数组，放要显示出来的东西，每一项是下面的名字之一，按 `String()` 转换：

| 名字 | 是什么 |
| --- | --- |
| `'statusBars'` | 状态栏：屏幕顶上显示时间、电量的一条 |
| `'navigationBars'` | 导航条：屏幕底下的返回、回桌面按钮或者手势横条 |
| `'captionBar'` | 标题栏：窗口以可以拖动、改大小的桌面窗口显示时，窗口顶上的一条 |
| `'systemBars'` | 上面三种 |
| `'ime'` | 软键盘 |

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 没有参数：`Failed to execute 'show' on 'WindowInsetsController': 1 argument required, but only 0 present.`
- `types` 不是数组（字符串也不行）：`Failed to execute 'show' on 'WindowInsetsController': types: expected an array of names, got "statusBars"`
- 有一个名字不在上面的表里：`Failed to execute 'show' on 'WindowInsetsController': types has no value "status"; expected one of: statusBars / navigationBars / captionBar / systemBars / ime`

**`DOMException`**

页面已经销毁时调用，抛 `InvalidStateError`：`Failed to execute 'show' on 'WindowInsetsController': the activity has been destroyed`。参数先检查：参数写错时抛的是上面的 `TypeError`。

## 说明

- 不在调用的当场显示。调用返回之后系统才显示出来，页面的窗口边衬跟着变，派发 [`windowinsetschange`](../activity/windowinsetschange-event.md)。这时再读 [`activity.windowInsets`](../activity/windowinsets.md)：显示出来的栏，[`isVisible()`](../window-insets/isvisible.md) 是 `true`。
- 显示 `'ime'` 时，要有一个拿着焦点的输入框，键盘才弹得出来。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const controller = activity.windowInsetsController;
  controller.hide(['systemBars']);
  setTimeout(() => controller.show(['systemBars']), 3000);
});
```

**效果**：页面打开时状态栏和导航条藏着，3 秒之后显示出来。

## 对应的 Android API

`WindowInsetsController.show(int types)`。Java 的参数是 `WindowInsets.Type` 的位掩码；这里是名字的数组。

## 参见

- [`hide()`](hide.md)：藏起来
- [`isVisible()`](../window-insets/isvisible.md)：看哪种栏正显示着
