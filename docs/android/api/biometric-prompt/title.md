---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#getTitle"
---

# `BiometricPrompt`：`title` 属性

**`title`** 只读属性是验证对话框的标题：告诉用户为什么要验证，比如「验证身份」「确认付款」。

## 值

字符串，不是空串。

- 可读：是。读到的是创建时给的 `title` 照 `String()` 转出来的字符串：给 `5` 读到 `'5'`。
- 可写：否。给它赋值抛 `TypeError`。建好之后不能改，要换标题就新建一个 `BiometricPrompt`。
- 没有默认值：创建时必须给，见[构造函数](constructor.md)。
- 弹出对话框时，它显示在对话框的最上面。

## 示例

```js
const prompt = new BiometricPrompt({ title: '确认付款', negativeButtonText: '取消' });
console.log(prompt.title);
```

**结果**：控制台输出 `确认付款`。

## 对应的 Android API

`BiometricPrompt.Builder.setTitle()` 设，`BiometricPrompt.getTitle()` 读。Java 的 `getTitle()` 返回 `CharSequence`，这里是字符串。

## 参见

- [`subtitle`](subtitle.md)、[`description`](description.md)：对话框上的另外两段字
- [`BiometricPrompt()`](constructor.md)
