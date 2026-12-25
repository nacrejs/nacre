---
type: reference
native: "android.widget.TextView#setInputType"
---

# `EditText`：`isAutoCorrectEnabled` 属性

**`isAutoCorrectEnabled`** 属性表示键盘是否自动纠正拼错的词。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- `true`：键盘可以把它认为拼错的词换成正确的写法。
- `false`：不要求键盘自动纠正。
- 只对文字类的 [`inputType`](inputtype.md) 起作用。
- 这是给输入法的设置：纠不纠正由输入法决定。

### 写错时

不报错。值按真假转换：`1` 得到 `true`，`''` 得到 `false`。

## 示例

```js
const message = new EditText();
message.inputType = 'shortMessage';
message.isAutoCorrectEnabled = true;
```

**效果**：用户写消息时，键盘把拼错的英文单词改成正确的写法。

## 对应的 Android API

`TextView.setInputType(int)` 里的 `InputType.TYPE_TEXT_FLAG_AUTO_CORRECT` 标记：`true` 时加上。

## 参见

- [`isSuggestionsEnabled`](issuggestionsenabled.md)：显示候选词
- [`autoCapitalize`](autocapitalize.md)：自动大写
