---
type: reference
native: "android.view.View.AccessibilityDelegate#performAccessibilityAction"
---

# `AccessibilityActionEvent`：`custom` 属性

**`custom`** 属性是自定义操作的名字：用户在读屏（TalkBack）的操作菜单里选了 App 自己加的哪一项。

## 值

字符串，[`accessibilityActions`](../view.md#实例属性) 里 `{ custom, label }` 写的 `custom`；是标准操作时是 `null`。

- 只读。给它赋值抛 `TypeError`。
- 是 App 起的名字，不是读屏念的 `label`：换了 `label` 的语言，这里不变。
- 用 [`new`](constructor.md) 创建时没给，是 `null`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const message = new TextView(e.activity);
  message.text = '明天下午三点开会';
  message.accessibilityActions = [
    { custom: 'reply', label: '回复' },
    { custom: 'forward', label: '转发' },
  ];
  message.addEventListener('accessibilityaction', (ev) => {
    if (ev.custom !== null) console.log('选了', ev.custom);
  });
  e.activity.setContentView(message);
});
```

**效果**：读屏的用户在操作菜单里选「转发」，控制台输出 `选了 forward`。

## 对应的 Android API

`AccessibilityDelegate.performAccessibilityAction()` 的参数 `action`：自定义操作在 Java 里是 App 自己登记的整数 id，这里是名字。

## 参见

- [`action`](action.md)：标准操作的名字
- [`AccessibilityActionEvent`](../accessibility-action-event.md)
