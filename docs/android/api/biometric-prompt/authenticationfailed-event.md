---
type: reference
native: "android.hardware.biometrics.BiometricPrompt.AuthenticationCallback#onAuthenticationFailed"
---

# `BiometricPrompt`：`authenticationfailed` 事件

**`authenticationfailed`** 事件在验证对话框弹着、用户试了一次但没被认出来时派发：比如按上去的不是录入过的手指。对话框还在，用户可以再试，[`authenticate()`](authenticate.md) 返回的 `Promise` 还没有结果。

## 语法

```
prompt.addEventListener('authenticationfailed', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是这个 `BiometricPrompt`，不能取消，不带别的数据。

## 什么时候派发

- 调了 `authenticate()`、对话框弹着时，用户的一次尝试没被认出来。
- 只在 `authenticate()` 返回的 `Promise` 兑现或拒绝之前派发；有了结果之后不再派发。
- 在稍后派发，不在系统报告的那一刻：正在执行的同步代码先跑完，事件才来。
- 失败的次数太多，系统暂时锁住生物识别：对话框关掉，`Promise` 被拒绝，`name` 是 `'NotAllowedError'`，`cause.code` 是 `'lockout'`。
- 监听器在调 `authenticate()` 之前、之后加都可以，`removeEventListener` 之后不再收到。

## 示例

### 数一数失败了几次

```js
/** @param {Activity} activity */
async function unlock(activity) {
  const prompt = new BiometricPrompt({ title: '解锁', negativeButtonText: '取消' });
  let failures = 0;
  prompt.addEventListener('authenticationfailed', () => {
    failures += 1;
    console.log('没认出来，第', failures, '次');
  });
  try {
    await prompt.authenticate(activity);
    console.log('通过，之前失败了', failures, '次');
  } catch (err) {
    if (err instanceof DOMException) console.log('没有通过', err.name);
  }
}
```

**效果**：调 `unlock(activity)` 弹出对话框。用户先按了一根没录入的手指，控制台输出 `没认出来，第 1 次`；再用录入过的手指，输出 `通过，之前失败了 1 次`。

## 对应的 Android API

`BiometricPrompt.AuthenticationCallback.onAuthenticationFailed()`。Java 在传给 `authenticate()` 的回调对象上调它，这里是 `BiometricPrompt` 上的事件。

## 参见

- [`authenticate()`](authenticate.md)
- [`authenticationhelp`](authenticationhelp-event.md)：传感器读的时候系统给的提示
