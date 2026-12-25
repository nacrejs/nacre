---
type: reference
native: "android.widget.TextView.OnEditorActionListener#onEditorAction"
---

# `EditText`：`imeaction` 事件

**`imeaction`** 事件在用户按下键盘上的动作键（比如「搜索」「完成」），或者硬件键盘的回车键时派发。监听器里调 `preventDefault()`，系统不做这个键默认的动作。

## 语法

```
field.addEventListener('imeaction', (event) => { })
```

## 事件对象

[`ImeActionEvent`](../ime-action-event.md)。`type` 是 `'imeaction'`，`target` 是这个输入框。另外带一个只读字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`action`](../ime-action-event/action.md) | 字符串 | 系统报的动作，[`imeAction`](imeaction.md) 的取值之一 |

`action` 是什么：

| 按了什么 | `action` |
| --- | --- |
| 屏幕键盘上的动作键 | 这个键的动作，就是输入框的 `imeAction`，比如 `'search'` |
| 硬件键盘的回车键，多行的输入框 | `'unspecified'` |
| 硬件键盘的回车键，单行的输入框 | 输入框的 `imeAction` |

可以取消：`cancelable` 是 `true`。

## 什么时候派发

- 用户按下动作键或者回车键时，当场派发。监听器全部执行完，系统再决定做不做默认的动作。
- 按一次只派发一次，按下和抬起不会各来一次。
- 没有监听器调 `preventDefault()` 时，系统做默认的动作：多行的输入框里插入一个换行；单行的输入框按 `imeAction` 做，比如 `'next'` 把焦点移到下一个能拿焦点的视图，`'done'` 收起键盘。各个动作见 [`imeAction`](imeaction.md)。
- 调了 `preventDefault()`：不换行，焦点不动，键盘也不收起。要做的事由监听器自己做。
- 视图自由时就能加监听器，放进页面后开始收到。

## 示例

### 按「搜索」时搜索并收起键盘

```js
const search = new EditText();
search.isMultiline = false;
search.imeAction = 'search';
search.addEventListener('imeaction', (e) => {
  e.preventDefault();
  search.blur();
  console.log('搜索：' + search.text);
});
```

**效果**：放进页面后，用户按键盘上的「搜索」键，键盘收起，控制台输出 `搜索：` 加上框里的内容。

### 多行的输入框里不让回车换行

```js
const note = new EditText();
note.addEventListener('imeaction', (e) => {
  console.log(e.action);
  e.preventDefault();
});
```

**效果**：放进页面后，用户按硬件键盘的回车键，控制台输出 `unspecified`，内容里不出现换行。

## 对应的 Android API

`TextView.setOnEditorActionListener()` 装的 `OnEditorActionListener` 的 `onEditorAction(v, actionId, event)`。`actionId` 是 `action`，从 `EditorInfo.IME_ACTION_*` 换成了字符串；Java 的回调返回 `true` 表示处理了，这里写成调 `preventDefault()`。

## 参见

- [`imeAction`](imeaction.md)：动作键是哪个
- [`ImeActionEvent`](../ime-action-event.md)：事件对象
- [做一个输入框](../../guides/text-input.md#键盘上的动作键)
