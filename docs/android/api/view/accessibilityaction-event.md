---
type: reference
native: "android.view.View.AccessibilityDelegate#performAccessibilityAction"
---

# `View`：`accessibilityaction` 事件

**`accessibilityaction`** 事件在用读屏（TalkBack）的用户对视图做了一个操作时派发：点两下（`'click'`）、在读屏的操作菜单里选了一项、读屏的焦点移过来，等等。代码调 [`performAccessibilityAction()`](performaccessibilityaction.md) 时也派发。

## 语法

```
view.addEventListener('accessibilityaction', (event) => { })
```

## 事件对象

[`AccessibilityActionEvent`](../accessibility-action-event.md)。`type` 是 `'accessibilityaction'`，`target` 是这个视图。

- 标准操作：[`action`](../accessibility-action-event/action.md) 是操作的名字，[`custom`](../accessibility-action-event/custom.md) 是 `null`。可以取消。带参数的操作（`'setProgress'`、`'setText'` 这些），参数在 [`arguments`](../accessibility-action-event/arguments.md) 里。
- 自定义操作（[`accessibilityActions`](accessibilityactions.md) 里写的 `{ custom, label }`）：`custom` 是 App 起的名字，`action` 是 `null`。不能取消。

## 什么时候派发

- 在系统要做这个操作的当场派发：监听器全部执行完，系统再决定做不做。
- 标准操作：监听器调了 `preventDefault()`，系统不做这个操作默认的那一步，并且当成已经做掉了。没调，系统照常做（比如 `'click'` 是派发 [`click`](click-event.md)）。视图本来不会做的操作（普通视图上的 `'expand'`），由监听器自己做，再调 `preventDefault()`。
- 自定义操作：系统没有要做的事，派发这个事件就是做掉了。
- 视图上所有的标准操作都派发，包括系统自己提供的（能点的视图上的 `'click'`、读屏的焦点移过来的 `'accessibilityFocus'`、输入框上的 `'setText'`）和带参数的。只有 `'setExtendedSelection'` 不派发，直接交给系统。
- 视图自由时就能加监听器，放进页面后开始收到。

## 示例

```js
const section = new LinearLayout();
const body = new TextView();
body.text = '退款会在 3 个工作日内原路退回。';
body.visibility = 'gone';
section.addView(body);
section.accessibilityActions = [{ action: 'expand', label: '展开说明' }];
section.addEventListener('accessibilityaction', (e) => {
  if (e.action === 'expand') {
    body.visibility = 'visible';
    section.accessibilityActions = [{ action: 'collapse', label: '收起说明' }];
    e.preventDefault();
  } else if (e.action === 'collapse') {
    body.visibility = 'gone';
    section.accessibilityActions = [{ action: 'expand', label: '展开说明' }];
    e.preventDefault();
  }
});
```

**效果**：读屏的用户在这一块上选「展开说明」，说明的文字出现，菜单里换成「收起说明」。

## 对应的 Android API

`View.AccessibilityDelegate.performAccessibilityAction(host, action, args)`：Java 要装一个委托、覆写这个方法、按整数 id 分辨操作，从 `args` 这个 `Bundle` 里取参数；返回 `true` 对应这里调 `preventDefault()`。

## 参见

- [`AccessibilityActionEvent`](../accessibility-action-event.md)
- [`accessibilityActions`](accessibilityactions.md)：读屏在视图上提供哪些操作
- [`performAccessibilityAction()`](performaccessibilityaction.md)：用代码做一个操作
