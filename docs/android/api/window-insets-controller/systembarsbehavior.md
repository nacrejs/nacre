---
type: reference
native: "android.view.WindowInsetsController#setSystemBarsBehavior"
---

# `WindowInsetsController`：`systemBarsBehavior` 属性

**`systemBarsBehavior`** 属性决定系统栏用 [`hide()`](hide.md) 藏起来之后，用户怎么把它们叫出来、叫出来之后怎样。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'default'` | 从栏原来所在的那条边往里滑，栏出来。开着手势导航时，返回、回桌面这些系统手势不管栏藏没藏都能用 |
| `'showTransientBarsBySwipe'` | 从栏原来所在的那条边往里滑，栏临时出来，盖在页面的内容上面，可能半透明，过一会儿自己藏回去 |
| `'showBarsByTouch'` | Android 11 上：用户在屏幕上一点，藏起来的栏就出来。从 Android 12 起不再支持 |

- 可读：是。读回的是写进去的值。
- 可写：是。
- 默认值：`'default'`。Android 11 上是 `'showBarsByTouch'`。
- 只有 JS 自己会改它，所以没有变化事件。
- 页面销毁之后照样能读能写，读回最后写进去的值，但不再起作用。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] systemBarsBehavior has no value "never"; expected one of: showBarsByTouch / default / showTransientBarsBySwipe, ignored
```

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const controller = e.activity.windowInsetsController;
  controller.systemBarsBehavior = 'showTransientBarsBySwipe';
  controller.hide(['systemBars']);
  console.log(controller.systemBarsBehavior);
});
```

**效果**

- 控制台输出 `showTransientBarsBySwipe`。
- 状态栏和导航条藏起来。从屏幕底边往上滑，导航条临时出来，过一会儿自己藏回去。

## 对应的 Android API

`WindowInsetsController.setSystemBarsBehavior(int)`、`getSystemBarsBehavior()`，合成了一个可读写的属性。取值是 `BEHAVIOR_*` 去掉前缀：`BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE` 写成 `'showTransientBarsBySwipe'`。Java 里已经废弃的 `BEHAVIOR_SHOW_BARS_BY_SWIPE` 和 `BEHAVIOR_DEFAULT` 是同一个值，这里只有 `'default'`。

## 参见

- [`hide()`](hide.md)
- [`WindowInsetsController`](../window-insets-controller.md)
