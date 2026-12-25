---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#isConfirmationRequired"
---

# `BiometricPrompt`：`isConfirmationRequired` 属性

**`isConfirmationRequired`** 只读属性表示人脸这类不用用户动手的验证方式认出来之后，要不要用户再点一下确认，验证才算通过。

指纹要用户把手指按上去，用户一定知道自己在验证。人脸不一样：用户看着屏幕，系统就可能认出来。要用户确认，能防止用户只是看了一眼屏幕就通过了验证。

## 值

布尔值。

- 可读：是。读到的是创建时给的 `isConfirmationRequired` 照 `Boolean()` 转出来的值。
- 可写：否。给它赋值抛 `TypeError`。
- 默认值：`true`。
- `true`：人脸认出来之后，对话框上出现一个确认按钮，用户点了它，`authenticate()` 的 `Promise` 才兑现。
- `false`：人脸认出来就算通过，对话框自己关掉。这只是给系统的建议：用户在系统设置里要求总是确认时，系统照样要用户确认。
- 对指纹、锁屏密码没有作用。

确认付款这类操作保持 `true`；用户刚登录过、再确认一次身份这类低风险的场景，可以写 `false`。

## 示例

```js
const quick = new BiometricPrompt({
  title: '解锁笔记',
  negativeButtonText: '取消',
  isConfirmationRequired: false,
});
const pay = new BiometricPrompt({ title: '确认付款', negativeButtonText: '取消' });
console.log(quick.isConfirmationRequired, pay.isConfirmationRequired);
```

**结果**：控制台输出 `false true`。

## 对应的 Android API

`BiometricPrompt.Builder.setConfirmationRequired(boolean)` 设，`BiometricPrompt.isConfirmationRequired()` 读，默认都是 `true`。

## 参见

- [`allowedAuthenticators`](allowedauthenticators.md)：允许用哪些方式验证
- [`BiometricPrompt()`](constructor.md)
