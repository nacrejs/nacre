---
type: reference
native: "android.view.WindowInsetsController#hide"
---

# `WindowInsetsController`：`hide()` 方法

**`hide()`** 方法把几种系统栏藏起来，或者收起软键盘。

## 语法

```
hide(types)
```

### 参数

**`types`**

一个数组，放要藏起来的东西，每一项是下面的名字之一，按 `String()` 转换：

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

- 没有参数：`Failed to execute 'hide' on 'WindowInsetsController': 1 argument required, but only 0 present.`
- `types` 不是数组（字符串也不行）：`Failed to execute 'hide' on 'WindowInsetsController': types: expected an array of names, got "statusBars"`
- 有一个名字不在上面的表里，包括藏不了的 `'systemGestures'` 这类：`Failed to execute 'hide' on 'WindowInsetsController': types has no value "status"; expected one of: statusBars / navigationBars / captionBar / systemBars / ime`

**`DOMException`**

页面已经销毁时调用，抛 `InvalidStateError`：`Failed to execute 'hide' on 'WindowInsetsController': the activity has been destroyed`。参数先检查：参数写错时抛的是上面的 `TypeError`。

## 说明

- 不在调用的当场藏。调用返回之后系统才藏起来，页面的窗口边衬跟着变，派发 [`windowinsetschange`](../activity/windowinsetschange-event.md)。这时再读 [`activity.windowInsets`](../activity/windowinsets.md)：藏起来的栏，[`isVisible()`](../window-insets/isvisible.md) 是 `false`，它的边衬是 0。
- 栏藏起来之后，用户从栏原来所在的那条边往里滑，栏会出来。出来之后是一直显示还是过一会儿自己藏回去，看 [`systemBarsBehavior`](systembarsbehavior.md)。
- 藏 `'ime'` 收起软键盘。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log('状态栏显示着', insets.isVisible('statusBars'));
  });
  activity.windowInsetsController.hide(['statusBars']);
});
```

**效果**：状态栏藏起来，导航条还在；控制台最后一次输出 `状态栏显示着 false`。

## 对应的 Android API

`WindowInsetsController.hide(int types)`。Java 的参数是 `WindowInsets.Type` 的位掩码，比如 `WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars()`；这里是名字的数组，`['statusBars', 'navigationBars']`。

## 参见

- [`show()`](show.md)：显示出来
- [`systemBarsBehavior`](systembarsbehavior.md)：藏起来之后栏怎么出来
- [`isVisible()`](../window-insets/isvisible.md)：看哪种栏正显示着
