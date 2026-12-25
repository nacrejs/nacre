---
type: reference
native: "android.widget.TextView#setInputType"
---

# `EditText`：`inputType` 属性

**`inputType`** 属性是输入的种类：输入框里要输入的是普通文字、数字、电话号码还是密码。键盘（输入法）据此提供合适的按键，内容据此决定怎么显示。

## 值

下面的字符串之一。

文字类：

| 取值 | 要输入的是 |
| --- | --- |
| `'text'` | 普通文字。默认值 |
| `'uri'` | 网址 |
| `'email'` | 邮箱地址 |
| `'emailSubject'` | 邮件的主题 |
| `'shortMessage'` | 一条短消息 |
| `'longMessage'` | 一段长消息，比如邮件的正文 |
| `'personName'` | 人名 |
| `'postalAddress'` | 邮寄地址 |
| `'password'` | 密码，内容显示成圆点 |
| `'visiblePassword'` | 密码，内容照常显示 |
| `'webEditText'` | 网页表单里的文字 |
| `'filter'` | 用来筛选列表的文字 |
| `'phonetic'` | 读音（注音） |
| `'webEmail'` | 网页表单里的邮箱地址 |
| `'webPassword'` | 网页表单里的密码，内容显示成圆点 |

数字类：

| 取值 | 要输入的是 |
| --- | --- |
| `'number'` | 不带正负号的整数 |
| `'signedNumber'` | 可以带正负号的整数 |
| `'decimal'` | 可以带小数点的数 |
| `'signedDecimal'` | 可以带正负号和小数点的数 |
| `'numberPassword'` | 数字密码，内容显示成圆点 |

其他：

| 取值 | 要输入的是 |
| --- | --- |
| `'phone'` | 电话号码 |
| `'datetime'` | 日期和时间 |
| `'date'` | 日期 |
| `'time'` | 时间 |
| `'none'` | 不从键盘输入 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'text'`。
- 键盘按这个种类显示按键。各个种类的键盘长什么样、密码是不是显示成圆点，由用户装的输入法决定。
- 数字类只收数字：`inputType` 是 `'number'` 时，用户打 `a1b2`，进入输入框的只有 `12`。
- 只管用户的输入。用代码写的 [`text`](text.md) 原样写进去：`'number'` 时写 `'a1b2'`，内容就是 `'a1b2'`。
- [`isMultiline`](ismultiline.md)、[`autoCapitalize`](autocapitalize.md)、[`isAutoCorrectEnabled`](isautocorrectenabled.md)、[`isSuggestionsEnabled`](issuggestionsenabled.md) 只对文字类起作用。三种密码（`'password'`、`'visiblePassword'`、`'webPassword'`）不管 `isMultiline` 是什么都是单行。数字类和其他的种类都是单行。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，`inputType` 保持原来的值。

```
[Nacre] inputType has no value "numeric"; expected one of: text / uri / email / emailSubject / shortMessage / longMessage / personName / postalAddress / password / visiblePassword / webEditText / filter / phonetic / webEmail / webPassword / number / signedNumber / decimal / signedDecimal / numberPassword / phone / datetime / date / time / none, ignored
```

## 示例

### 只能输入数字

```js
const quantity = new EditText();
quantity.inputType = 'number';
console.log(quantity.inputType);
```

**结果**：控制台输出 `number`。放进页面后，用户打字母不进输入框，只有数字进得去。

### 密码框

```js
const password = new EditText();
password.hint = '密码';
password.inputType = 'password';
```

**效果**：放进页面后，打的每个字显示成圆点，输入框只有一行。`password.text` 读到的是真实的内容。

## 对应的 Android API

`TextView.setInputType(int)` 和 `getInputType()`。Java 的 `inputType` 是类别、变体和几个标记拼成的一个整数；这里的 `inputType` 只是类别加变体，几个标记分成了 `isMultiline`、`autoCapitalize`、`isAutoCorrectEnabled`、`isSuggestionsEnabled` 四个属性。

| Java | JS |
| --- | --- |
| `TYPE_CLASS_TEXT \| TYPE_TEXT_VARIATION_NORMAL` | `'text'` |
| `TYPE_CLASS_TEXT \| TYPE_TEXT_VARIATION_EMAIL_ADDRESS` | `'email'` |
| `TYPE_CLASS_TEXT \| TYPE_TEXT_VARIATION_PASSWORD` | `'password'` |
| `TYPE_CLASS_NUMBER \| TYPE_NUMBER_FLAG_DECIMAL` | `'decimal'` |
| `TYPE_CLASS_NUMBER \| TYPE_NUMBER_VARIATION_PASSWORD` | `'numberPassword'` |
| `TYPE_CLASS_PHONE` | `'phone'` |
| `TYPE_CLASS_DATETIME \| TYPE_DATETIME_VARIATION_DATE` | `'date'` |
| `TYPE_NULL` | `'none'` |
| `TYPE_TEXT_FLAG_MULTI_LINE` | `isMultiline = true` |

## 参见

- [`isMultiline`](ismultiline.md)：单行还是多行
- [`imeAction`](imeaction.md)：键盘上的动作键
- [做一个输入框](../../guides/text-input.md#选键盘的种类)
- [枚举](../enums.md)：取值写成字符串的规则
