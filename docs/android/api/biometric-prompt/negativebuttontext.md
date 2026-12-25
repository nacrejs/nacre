---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#getNegativeButtonText"
---

# `BiometricPrompt`：`negativeButtonText` 属性

**`negativeButtonText`** 只读属性是验证对话框上关掉按钮的字。用户点这个按钮，表示不用生物识别，[`authenticate()`](authenticate.md) 的 `Promise` 被拒绝。

## 值

字符串或 `null`。

- 可读：是。读到的是创建时给的 `negativeButtonText` 照 `String()` 转出来的字符串。
- 可写：否。给它赋值抛 `TypeError`。
- 没有默认值，取决于 [`allowedAuthenticators`](allowedauthenticators.md)：
  - 没有 `'deviceCredential'` 时，创建时必须给，读到的是不空的字符串。
  - 有 `'deviceCredential'` 时，创建时不能给，读到的是 `null`。这时对话框上没有关掉按钮，有改用锁屏密码的入口。

用户点关掉按钮时：

- 对话框关掉，`authenticate()` 的 `Promise` 被拒绝，错误是 `DOMException`，`name` 是 `'NotAllowedError'`。
- 错误的 `cause.code` 是 `'negativeButton'`，`cause.message` 是 `The user pressed the negative button`。

按钮上的字写成用户接下来能做的事，比如「用密码登录」：App 收到 `'negativeButton'` 的拒绝后，转去自己的密码登录。

## 示例

```js
/** @param {Activity} activity */
async function signIn(activity) {
  const prompt = new BiometricPrompt({ title: '登录', negativeButtonText: '用密码登录' });
  try {
    await prompt.authenticate(activity);
    console.log('已登录');
  } catch (err) {
    if (!(err instanceof DOMException)) throw err;
    const cause = /** @type {BiometricPromptError | undefined} */ (err.cause);
    if (cause !== undefined && cause.code === 'negativeButton') console.log('显示密码登录');
  }
}
```

**效果**：调 `signIn(activity)` 弹出对话框，用户点「用密码登录」，控制台输出 `显示密码登录`。

## 对应的 Android API

`BiometricPrompt.Builder.setNegativeButton(text, executor, listener)` 设，`BiometricPrompt.getNegativeButtonText()` 读。Java 在用户点按钮时调 `listener`；这里没有监听器，`authenticate()` 的 `Promise` 被拒绝，`cause.code` 是 `'negativeButton'`。Java 不许同时设关掉按钮和 `DEVICE_CREDENTIAL`，在 `build()` 时抛 `IllegalArgumentException`；这里在创建时抛 `TypeError`。

## 参见

- [`allowedAuthenticators`](allowedauthenticators.md)：有没有 `'deviceCredential'` 决定要不要这个按钮
- [`authenticate()`](authenticate.md)：被拒绝时的各种原因
- [`BiometricPrompt()`](constructor.md)
