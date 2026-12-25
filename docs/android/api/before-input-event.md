---
type: reference
native: android.text.InputFilter
---

# `BeforeInputEvent`

**`BeforeInputEvent`** 表示用户对输入框内容的一次修改，在修改做之前。

[`EditText`](edit-text.md) 的 [`beforeinput`](edit-text/beforeinput-event.md) 事件是它。它说明这次修改要把内容里从 `start` 到 `end` 的那一段换成 `data`；监听器调 `preventDefault()`，这次修改就不做。

**继承关系**：[`Event`](event.md) → `BeforeInputEvent`

## 构造函数

[`BeforeInputEvent()`](before-input-event/constructor.md)

创建一个 `BeforeInputEvent`。运行时派发 `beforeinput` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type`、`target` 和 `cancelable`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`start`](before-input-event/start.md) <small>只读</small> | 要换掉的那一段从哪里开始 |
| [`end`](before-input-event/end.md) <small>只读</small> | 要换掉的那一段在哪里结束 |
| [`data`](before-input-event/data.md) <small>只读</small> | 要换上去的文字 |
| [`isComposing`](before-input-event/iscomposing.md) <small>只读</small> | 输入法是不是正在组字 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`EditText`](edit-text.md) | [`beforeinput`](edit-text/beforeinput-event.md) |

运行时派发的 `beforeinput` 可以取消：`cancelable` 是 `true`，监听器调了 `preventDefault()`，内容不变。输入法正在组字时 `cancelable` 是 `false`。监听器是当场执行的，系统等监听器全部执行完再决定改不改。

## 示例

```js
const field = new EditText();
field.maxLength = 6;
field.addEventListener('beforeinput', (e) => {
  const next = field.text.slice(0, e.start) + e.data + field.text.slice(e.end);
  console.log(e instanceof BeforeInputEvent, next);
});
```

**效果**：放进页面后，用户每次修改之前，控制台输出 `true` 和这次修改做完之后的内容。

## 对应的 Android API

没有对应的 Java 类。最接近的是 `InputFilter.filter()` 的参数：`dstart`、`dend` 是 `start`、`end`，`source` 里要换上去的那一段是 `data`。

## 参见

- [`beforeinput`](edit-text/beforeinput-event.md)：派发这个事件的地方
- [`EditText`](edit-text.md)
- [做一个输入框](../guides/text-input.md#只允许某些字符)
