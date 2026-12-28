---
type: reference
native: "android.view.View.AccessibilityDelegate#performAccessibilityAction"
---

# `AccessibilityActionEvent`：`action` 属性

**`action`** 属性是标准操作的名字：系统要视图做的是哪个操作。

## 值

字符串，[`accessibilityActions`](../view.md#实例属性) 那张表里的名字之一，比如 `'click'`、`'expand'`；是自定义操作时是 `null`。

- 只读。给它赋值抛 `TypeError`。
- 用读屏点两下是 `'click'`，读屏的焦点移过来是 `'accessibilityFocus'`，代码调 [`performAccessibilityAction()`](../view.md#实例方法) 是传进去的名字。
- 用 [`new`](constructor.md) 创建时没给，是 `null`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const card = new LinearLayout(e.activity);
  card.accessibilityActions = [{ action: 'dismiss', label: '不再显示' }];
  card.addEventListener('accessibilityaction', (ev) => {
    if (ev.action === 'dismiss') {
      card.visibility = 'gone';
      ev.preventDefault();
    }
  });
  e.activity.setContentView(card);
});
```

**效果**：读屏的用户在卡片上选「不再显示」，卡片消失。

## 对应的 Android API

`AccessibilityDelegate.performAccessibilityAction()` 的参数 `action`：`AccessibilityNodeInfo.ACTION_DISMISS` 是 `'dismiss'`，其余同理。

## 参见

- [`custom`](custom.md)：自定义操作的名字
- [`AccessibilityActionEvent`](../accessibility-action-event.md)
