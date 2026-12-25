---
type: reference
native: "android.view.View#setAutofillHints"
---

# `View`：`autofillHints` 属性

**`autofillHints`** 属性告诉自动填充服务这个视图里该填什么：用户名、密码、邮箱、地址这类。

自动填充服务是用户在系统设置里选的一个程序，比如密码管理器。它记住用户填过的内容，用户点进输入框时给出候选，选了就替用户填上。见 [`AutofillManager`](../autofill-manager.md)。

## 值

字符串的数组。

- 可读：是。读回的是写进去的名字，一份冻结的副本：之后改原来的数组不影响它。要改就整个重写。
- 可写：是。视图自由时也能写，放进页面时交给系统。
- 默认值：`[]`，没有提示，服务自己判断这个视图是什么。写回 `[]` 也是。
- 别的可迭代对象（比如 `Set`）也行。每一项先用 `String()` 转成字符串。
- 一个视图可以写几个名字。比如账号可以是邮箱：`['username', 'emailAddress']`。
- 收任何不是空串的字符串，不打警告。

Android 定义的名字：

| 名字 | 这个视图里填的是 |
| --- | --- |
| `'username'` | 登录用的用户名 |
| `'password'` | 密码 |
| `'emailAddress'` | 邮箱地址 |
| `'name'` | 人名 |
| `'phone'` | 电话号码 |
| `'postalAddress'` | 邮寄地址 |
| `'postalCode'` | 邮政编码 |
| `'creditCardNumber'` | 信用卡卡号 |
| `'creditCardSecurityCode'` | 信用卡的安全码：卡背面的三位或四位数字 |
| `'creditCardExpirationDate'` | 信用卡的有效期，整个日期在一个输入框里 |
| `'creditCardExpirationDay'` | 信用卡有效期的日 |
| `'creditCardExpirationMonth'` | 信用卡有效期的月 |
| `'creditCardExpirationYear'` | 信用卡有效期的年 |

- 自动填充服务还认别的名字，比如 AndroidX 定义的 `'newPassword'`（注册、改密码时设的新密码）、`'smsOTPCode'`（短信验证码）。一个名字服务认不认，由服务决定。
- 服务不看的视图写了也没用，见 [`importantForAutofill`](importantforautofill.md)。

### 写错时

- 不是数组也不是别的可迭代对象，比如一个字符串、`null`、`undefined`：抛 `TypeError`，比如 `autofillHints: expected an array of strings, got "username"`。一个名字也要写成数组：`['username']`。
- 有一项是空串：抛 `TypeError`：`autofillHints: a hint cannot be an empty string`。

抛了之后值不变。

## 示例

```js
const account = new EditText();
account.autofillHints = ['username', 'emailAddress'];
const password = new EditText();
password.inputType = 'password';
password.autofillHints = ['password'];
console.log(JSON.stringify(account.autofillHints), Object.isFrozen(account.autofillHints));
```

**结果**：控制台输出 `["username","emailAddress"] true`。两个输入框放进页面后，服务知道哪个填账号、哪个填密码。

```js
const field = new EditText();
const hints = ['postalAddress'];
field.autofillHints = hints;
hints.push('postalCode');
console.log(field.autofillHints.length);
```

**结果**：控制台输出 `1`。写进去之后再改 `hints`，`autofillHints` 不变。

## 对应的 Android API

`View.setAutofillHints(String...)` 和 `getAutofillHints()`。`View.AUTOFILL_HINT_PASSWORD` 这些常量的值就是 `'password'` 这些字符串，这里直接写字符串。Java 没有提示时 `getAutofillHints()` 返回 `null`，这里读出 `[]`；清掉提示写 `[]`，写 `null` 抛 `TypeError`。

## 参见

- [`importantForAutofill`](importantforautofill.md)：服务看不看这个视图
- [`AutofillManager`](../autofill-manager.md)：一次填写完成了还是放弃了
- [`inputType`](../edit-text/inputtype.md)：输入框里输入的种类
- [做一个输入框](../../guides/text-input.md#做一个表单)
