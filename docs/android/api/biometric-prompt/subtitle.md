---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#getSubtitle"
---

# `BiometricPrompt`：`subtitle` 属性

**`subtitle`** 只读属性是验证对话框上标题下面的一行字，比如「查看余额前先确认是你本人」。

## 值

字符串或 `null`。

- 可读：是。读到的是创建时给的 `subtitle` 照 `String()` 转出来的字符串：给 `5` 读到 `'5'`。
- 可写：否。给它赋值抛 `TypeError`。
- 默认值：`null`。创建时没给，或者给了 `null`、`undefined`，是 `null`。
- 是 `null` 时对话框上没有这一行；是字符串时，它显示在标题下面。

## 示例

```js
const prompt = new BiometricPrompt({
  title: '验证身份',
  subtitle: '查看余额前先确认是你本人',
  negativeButtonText: '取消',
});
const plain = new BiometricPrompt({ title: '验证身份', negativeButtonText: '取消' });
console.log(prompt.subtitle, plain.subtitle);
```

**结果**：控制台输出 `查看余额前先确认是你本人 null`。

## 对应的 Android API

`BiometricPrompt.Builder.setSubtitle()` 设，`BiometricPrompt.getSubtitle()` 读。没设时 Java 的 `getSubtitle()` 也是 `null`。

## 参见

- [`title`](title.md)、[`description`](description.md)
- [`BiometricPrompt()`](constructor.md)
