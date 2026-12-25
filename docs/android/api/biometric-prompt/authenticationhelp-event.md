---
type: reference
native: "android.hardware.biometrics.BiometricPrompt.AuthenticationCallback#onAuthenticationHelp"
---

# `BiometricPrompt`：`authenticationhelp` 事件

**`authenticationhelp`** 事件在验证对话框弹着、传感器读的时候，系统要告诉用户该怎么做时派发：比如手指只按到了一部分、移得太快、传感器脏了。对话框还在，用户照着做了可以再试。

## 语法

```
prompt.addEventListener('authenticationhelp', (event) => { })
```

## 事件对象

[`BiometricHelpEvent`](../biometric-help-event.md)。`target` 是这个 `BiometricPrompt`，不能取消。带两个字段：

| 字段 | 意思 |
| --- | --- |
| [`helpCode`](../biometric-help-event/helpcode.md) | 出了什么情况，比如 `'acquiredPartial'`（只按到了一部分） |
| [`helpString`](../biometric-help-event/helpstring.md) | 系统给用户的一句话，跟着手机的语言 |

## 什么时候派发

- 调了 `authenticate()`、对话框弹着时，传感器读到的东西不够好，系统给出提示。
- 只在 `authenticate()` 返回的 `Promise` 兑现或拒绝之前派发；有了结果之后不再派发。
- 在稍后派发，不在系统报告的那一刻：正在执行的同步代码先跑完，事件才来。
- 系统的对话框自己也显示这句话，App 不用再显示一遍。
- 监听器在调 `authenticate()` 之前、之后加都可以，`removeEventListener` 之后不再收到。

## 示例

### 记下系统给的提示

```js
/** @param {Activity} activity */
async function unlock(activity) {
  const prompt = new BiometricPrompt({ title: '解锁', negativeButtonText: '取消' });
  prompt.addEventListener('authenticationhelp', (e) => {
    console.log(e.helpCode, e.helpString);
  });
  try {
    await prompt.authenticate(activity);
  } catch (err) {
    if (err instanceof DOMException) console.log('没有通过', err.name);
  }
}
```

**效果**：调 `unlock(activity)` 弹出对话框。用户手指只按到传感器的一角，控制台输出 `acquiredPartial` 和系统给的那句话。

## 对应的 Android API

`BiometricPrompt.AuthenticationCallback.onAuthenticationHelp(int helpCode, CharSequence helpString)`。Java 在传给 `authenticate()` 的回调对象上调它，这里是 `BiometricPrompt` 上的事件，两个参数是事件对象的 `helpCode`、`helpString`。

## 参见

- [`BiometricHelpEvent`](../biometric-help-event.md)
- [`authenticate()`](authenticate.md)
- [`authenticationfailed`](authenticationfailed-event.md)：一次尝试没被认出来
