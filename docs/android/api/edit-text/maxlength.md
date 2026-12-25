---
type: reference
native: "android.text.InputFilter.LengthFilter"
---

# `EditText`：`maxLength` 属性

**`maxLength`** 属性是用户最多能在输入框里输入多少个字符。

## 值

0 或更大的整数，或者 `null`。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`null`，不限。
- 按 UTF-16 码元数，和 JS 字符串的 `length` 一样：一个汉字算 1，一个表情符号这类不在基本平面里的字符算 2。
- 只限制用户的输入。内容已经到了这个长度时，用户再打的字不进输入框；一次打进的几个字超出时，超出的部分被截掉。截的时候不会把一个算 2 的字符截成两半。
- 用代码写的 [`text`](text.md) 不受限制，不会被截短。把 `maxLength` 改得比现有内容短，现有内容也不变。
- `0`：用户一个字也打不进去。
- [`beforeinput`](beforeinput-event.md) 在截之前派发：事件的 `data` 是用户要输入的全部文字，监听器没取消时，再按 `maxLength` 截。
- 输入法正在组字时（比如拼音还没选字）不截，确定之后再截。

### 写错时

- 小数向零取整：`3.9` 得到 3。字符串里的数照常转换：`'6'` 得到 6。
- `null` 和 `undefined` 得到 `null`，不限。
- 转不成有限的数：抛 `TypeError`，比如 `maxLength: expected a finite number, got "abc"`。
- 负数：抛 `RangeError`，比如 `maxLength: -1 is negative; expected 0 or more`。
- 抛了之后值不变。

## 示例

### 验证码最多 6 位

```js
const code = new EditText();
code.inputType = 'number';
code.maxLength = 6;
console.log(code.maxLength);
```

**结果**：控制台输出 `6`。放进页面后，用户只能输入数字，打到第 6 位之后再打的不进去。

### 用代码写的不截

```js
const field = new EditText();
field.maxLength = 2;
field.text = 'abcdef';
console.log(field.text);
```

**结果**：控制台输出 `abcdef`。

## 对应的 Android API

Java 用 `TextView.setFilters()` 装一个 `InputFilter.LengthFilter`。这里是一个属性，只限制用户的输入，用代码写的 `text` 不截。

## 参见

- [`beforeinput`](beforeinput-event.md)：按自己的规则拦下修改
- [做一个输入框](../../guides/text-input.md#限制长度)
