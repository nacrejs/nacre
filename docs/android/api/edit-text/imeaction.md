---
type: reference
native: "android.widget.TextView#setImeOptions"
---

# `EditText`：`imeAction` 属性

**`imeAction`** 属性是键盘上的动作键：键盘右下角那个键表示什么动作，比如「搜索」「下一项」「完成」。

## 值

下面的字符串之一：

| 取值 | 动作 | 用户按下、监听器没有取消时，系统做什么 |
| --- | --- | --- |
| `'unspecified'` | 不指定，由输入法决定。默认值 | — |
| `'none'` | 没有动作 | — |
| `'go'` | 前往，比如打开输入的网址 | 单行的输入框：焦点移到下一个能拿焦点的视图 |
| `'search'` | 搜索 | 单行的输入框：焦点移到下一个能拿焦点的视图 |
| `'send'` | 发送 | 单行的输入框：焦点移到下一个能拿焦点的视图 |
| `'next'` | 下一项 | 焦点移到下一个能拿焦点的视图 |
| `'done'` | 完成 | 键盘收起 |
| `'previous'` | 上一项 | 焦点移到上一个能拿焦点的视图 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'unspecified'`。
- 用户按下动作键时，输入框派发 [`imeaction`](imeaction-event.md)，事件的 `action` 是这里的值。监听器调了 `preventDefault()`，系统不做表里最后一列的事：焦点不动，键盘也不收起。
- 键上显示的是文字还是图标、显示成什么样，由输入法决定。
- 输入框有焦点、键盘正弹着时改它，键盘上的键马上换成新的，按下去报的也是新的动作。
- 多行的输入框上按回车，系统默认做的是换行，见 [`isMultiline`](ismultiline.md)。所以动作键配单行的输入框用。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，`imeAction` 保持原来的值。

```
[Nacre] imeAction has no value "enter"; expected one of: unspecified / none / go / search / send / next / done / previous, ignored
```

## 示例

### 搜索框

```js
const search = new EditText();
search.hint = '搜索';
search.isMultiline = false;
search.imeAction = 'search';
search.addEventListener('imeaction', (e) => {
  e.preventDefault();
  search.blur();
  console.log('搜索：' + search.text);
});
```

**效果**：放进页面后，键盘的动作键是「搜索」。用户按下它，键盘收起，控制台输出 `搜索：` 加上框里的内容。不调 `preventDefault()` 的话，焦点会移到下一个能拿焦点的视图。

### 表单里跳到下一项

```js
const account = new EditText();
account.isMultiline = false;
account.imeAction = 'next';
const password = new EditText();
password.inputType = 'password';
password.imeAction = 'done';
```

**效果**：两个输入框依次放进页面后，在 `account` 里按「下一项」，焦点移到 `password`；在 `password` 里按「完成」，键盘收起。

## 对应的 Android API

`TextView.setImeOptions(int)` 和 `getImeOptions()` 里的动作：`EditorInfo.IME_ACTION_SEARCH` 写成 `'search'`，其余同理，去掉 `IME_ACTION_` 前缀、改成首字母小写的驼峰写法。用户按下动作键时 Java 调 `TextView.OnEditorActionListener`，这里派发 `imeaction` 事件。

## 参见

- [`imeaction`](imeaction-event.md)：按了动作键
- [做一个输入框](../../guides/text-input.md#键盘上的动作键)
