---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#getAllowedAuthenticators"
---

# `BiometricPrompt`：`allowedAuthenticators` 属性

**`allowedAuthenticators`** 只读属性是验证对话框允许用户用哪些方式验证。用户用其中任何一种通过，[`authenticate()`](authenticate.md) 的 `Promise` 就兑现。

## 值

验证方式名字的数组，冻结的，至少一项，每个名字只出现一次，按创建时给的顺序：

| 名字 | 意思 |
| --- | --- |
| `'biometricStrong'` | 强生物识别：系统评为「强」的指纹或人脸 |
| `'biometricWeak'` | 任何生物识别：「强」的和「弱」的都算 |
| `'deviceCredential'` | 锁屏密码：PIN、图案或密码 |
| `'identityCheck'` | 身份检查。Android 16 起 |

各个名字的详细含义见 [`BiometricManager`](../biometric-manager.md#验证方式)。

- 可读：是。每次读到的是同一个数组。
- 可写：否。给它赋值抛 `TypeError`；数组是冻结的，改里面的项也抛 `TypeError`。
- 默认值：`['biometricWeak']`。
- 有 `'deviceCredential'` 时，[`negativeButtonText`](negativebuttontext.md) 是 `null`，对话框上有改用锁屏密码的入口；用户输对锁屏密码时，`authenticate()` 兑现的 `authenticationType` 是 `'deviceCredential'`。
- 写了手机用不了的方式（比如手机没有录入指纹），`authenticate()` 的 `Promise` 被拒绝，`name` 是 `'NotSupportedError'`。弹对话框之前，可以先用 [`canAuthenticate()`](../biometric-manager/canauthenticate.md) 拿同一个数组问一下。

## 示例

```js
const prompt = new BiometricPrompt({
  title: '确认付款',
  allowedAuthenticators: ['biometricStrong', 'deviceCredential', 'biometricStrong'],
});
console.log(prompt.allowedAuthenticators.join(','), Object.isFrozen(prompt.allowedAuthenticators));
const ready = application.biometricManager.canAuthenticate(prompt.allowedAuthenticators);
console.log(ready);
```

**结果**：控制台先输出 `biometricStrong,deviceCredential true`：重复的名字只留一个。再输出这两种方式现在能不能用，比如 `success`。

## 对应的 Android API

`BiometricPrompt.Builder.setAllowedAuthenticators(int)` 设，`BiometricPrompt.getAllowedAuthenticators()` 读。Java 是 `Authenticators.BIOMETRIC_STRONG`、`BIOMETRIC_WEAK`、`DEVICE_CREDENTIAL`、`IDENTITY_CHECK` 按位或起来的整数，这里是名字的数组。

## 参见

- [`negativeButtonText`](negativebuttontext.md)
- [`BiometricManager.canAuthenticate()`](../biometric-manager/canauthenticate.md)
- [`BiometricPrompt()`](constructor.md)
