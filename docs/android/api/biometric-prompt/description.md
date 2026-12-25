---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#getDescription"
---

# `BiometricPrompt`：`description` 属性

**`description`** 只读属性是验证对话框上更长的一段说明，比如这次验证要确认的是哪一笔付款。

## 值

字符串或 `null`。

- 可读：是。读到的是创建时给的 `description` 照 `String()` 转出来的字符串。
- 可写：否。给它赋值抛 `TypeError`。
- 默认值：`null`。创建时没给，或者给了 `null`、`undefined`，是 `null`。
- 是 `null` 时对话框上没有这段说明；是字符串时，它显示在标题和副标题下面。

## 示例

```js
const prompt = new BiometricPrompt({
  title: '确认付款',
  description: '向 example.com 付款 128.00 元',
  negativeButtonText: '取消',
});
console.log(prompt.description);
```

**结果**：控制台输出 `向 example.com 付款 128.00 元`。

## 对应的 Android API

`BiometricPrompt.Builder.setDescription()` 设，`BiometricPrompt.getDescription()` 读。

## 参见

- [`title`](title.md)、[`subtitle`](subtitle.md)
- [`BiometricPrompt()`](constructor.md)
