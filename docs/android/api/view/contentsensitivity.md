---
type: reference
native: "android.view.View#setContentSensitivity"
---

# `View`：`contentSensitivity` 属性

**`contentSensitivity`** 属性表示视图上的内容是不是敏感的：密码、验证码、银行卡号这类不该出现在屏幕共享和录屏里的内容。用户共享屏幕或者录屏时，系统把敏感的视图画出来的内容从共享和录下来的画面里藏起来。

> **注意**：从 Android 15 起才有这个属性。Android 11 到 14 上视图没有它，用之前先判断 `'contentSensitivity' in View.prototype`。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'auto'` | 由系统判断，比如密码输入框算敏感 |
| `'sensitive'` | 敏感：共享屏幕和录屏时藏起来 |
| `'notSensitive'` | 不敏感：系统不再按自己的判断藏它 |

- 可读：是。读回的是写进去的名字。
- 可写：是。视图自由时也能写，放进页面之后生效。
- 默认值：`'auto'`。
- 只有 JS 自己会改它，所以没有变化事件。
- 系统自带的录屏录下来的画面里不藏：系统的录屏不受这项保护（Pixel 6，Android 17）。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] contentSensitivity has no value "secret"; expected one of: auto / sensitive / notSensitive, ignored
```

## 示例

```js
const otp = new TextView();
otp.text = '验证码 482913';
if ('contentSensitivity' in View.prototype) {
  otp.contentSensitivity = 'sensitive';
  console.log(otp.contentSensitivity);
}
```

**结果**：Android 15 起控制台输出 `sensitive`；更老的系统上什么都不输出。

## 对应的 Android API

`View.setContentSensitivity(int)` 和 `getContentSensitivity()`。`View.CONTENT_SENSITIVITY_SENSITIVE` 写成 `'sensitive'`，`CONTENT_SENSITIVITY_NOT_SENSITIVE` 写成 `'notSensitive'`，`CONTENT_SENSITIVITY_AUTO` 写成 `'auto'`。

## 参见

- [`accessibilityDataSensitive`](accessibilitydatasensitive.md)：对读屏以外的无障碍服务藏起来
- [`EditText`](../edit-text.md)
