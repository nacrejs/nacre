---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#authenticate"
---

# `BiometricPrompt`：`authenticate()` 方法

**`authenticate()`** 方法在一个页面上弹出系统的验证对话框，返回一个 `Promise`：用户验证通过时兑现，用户关掉对话框、验证不了时拒绝。

## 语法

```
authenticate(activity)
authenticate(activity, { signal })
```

### 参数

**`activity`**

对话框盖在哪个页面上，一个 [`Activity`](../activity.md)。页面不能已经销毁。

**`options.signal`**

可选，一个 [`AbortSignal`](../abort-signal.md)。它被取消时，对话框关掉，`Promise` 被拒绝，错误是这个 `signal` 的 [`reason`](../abort-signal/reason.md)。调用时它已经被取消了，不弹对话框，直接拒绝成 `signal.reason`。

### 返回值

`Promise<object>`。用户验证通过时兑现成一个冻结的对象，只有一个成员：

| 成员 | 值 |
| --- | --- |
| `authenticationType` | 用户是怎么通过的：`'biometric'`（指纹、人脸）或 `'deviceCredential'`（锁屏密码） |

不能验证、用户没有验证就离开时，`Promise` 被拒绝，错误是 [`DOMException`](../dom-exception.md)：

- `name` 按原因分，见下表。
- `message` 是 `Failed to execute 'authenticate' on 'BiometricPrompt': ` 后面接 `cause.message`；系统没给原话时接 `cause.code`。
- `cause` 是一个 `Error`，`name` 是 `'BiometricPromptError'`，`code` 是下表里的原因，`message` 是系统给的原话，跟着手机的语言。

| `cause.code` | `name` | 什么时候 |
| --- | --- | --- |
| `'negativeButton'` | `NotAllowedError` | 用户点了关掉按钮（[`negativeButtonText`](negativebuttontext.md)）。`cause.message` 是 `The user pressed the negative button` |
| `'userCanceled'` | `NotAllowedError` | 用户按返回键关掉了对话框 |
| `'lockout'` | `NotAllowedError` | 失败的次数太多，生物识别暂时锁住了，过一会儿才能再用 |
| `'lockoutPermanent'` | `NotAllowedError` | 锁住的次数太多，用户用锁屏密码解锁手机之前不能再用生物识别 |
| `'canceled'` | `AbortError` | 系统取消了这次验证：App 离开前台，或者页面销毁了（这时 `cause.message` 是 `The activity was destroyed`） |
| `'timeout'` | `TimeoutError` | 等了太久没有结果 |
| `'noBiometrics'` | `NotSupportedError` | 只允许生物识别，用户没有录入指纹、人脸 |
| `'noDeviceCredential'` | `NotSupportedError` | 允许锁屏密码，用户没有设锁屏密码 |
| `'hwNotPresent'` | `NotSupportedError` | 手机没有要的传感器 |
| `'hwUnavailable'` | `NotSupportedError` | 传感器现在用不了 |
| `'securityUpdateRequired'` | `NotSupportedError` | 传感器发现了安全漏洞，系统更新之前不能用 |
| `'identityCheckNotActive'` | `NotSupportedError` | 要的是身份检查，它现在没有生效。Android 16 起 |
| `'notEnabledForApps'` | `NotSupportedError` | 系统不允许在 App 里用生物识别验证用户。Android 16 起 |
| `'unableToProcess'` | `UnknownError` | 传感器处理不了这次读到的东西 |
| `'noSpace'` | `UnknownError` | 系统没有空间完成这次操作 |
| `'vendor'` | `UnknownError` | 手机厂商自己定义的错误 |
| `'unknown'` | `UnknownError` | 运行时不认识的错误：比这个运行时新的 Android 给的，或者系统弹对话框时出了意外 |

`signal` 被取消时，错误是 `signal.reason`，不是上面这种带 `cause` 的 `DOMException`：没传原因时它是 `name` 为 `'AbortError'` 的 `DOMException`，没有 `cause`。

### 异常

下面这些在调用时当场抛出，不弹对话框。

**`TypeError`**

- 没传参数：`Failed to execute 'authenticate' on 'BiometricPrompt': 1 argument required, but only 0 present.`
- `activity` 不是 `Activity`，比如传了一个普通对象：`Failed to execute 'authenticate' on 'BiometricPrompt': expected an Activity, got Object`
- 第二个参数不是对象：`Failed to execute 'authenticate' on 'BiometricPrompt': options must be an object, got 5`
- `signal` 不是 `AbortSignal`：`Failed to execute 'authenticate' on 'BiometricPrompt': options.signal must be an AbortSignal, got Object`
- 没在 `nacre.config.json` 里声明 `android.permission.USE_BIOMETRIC`：`Failed to execute 'authenticate' on 'BiometricPrompt': "android.permission.USE_BIOMETRIC" is not declared in the App's manifest; add it to "permissions" in nacre.config.json`

**`DOMException`**

- 页面已经销毁，`InvalidStateError`：`Failed to execute 'authenticate' on 'BiometricPrompt': the activity has been destroyed`
- 这个 `BiometricPrompt` 的对话框还弹着，`InvalidStateError`：`Failed to execute 'authenticate' on 'BiometricPrompt': this prompt is already showing its dialog`。等上一次的 `Promise` 兑现或拒绝之后再调。

## 说明

- 用户试了一次没被认出来，`Promise` 不拒绝：对话框还在，用户可以再试，`BiometricPrompt` 上派发 [`authenticationfailed`](authenticationfailed-event.md)。传感器读的时候系统给的提示派发成 [`authenticationhelp`](authenticationhelp-event.md)。这两个事件都在 `Promise` 有结果之前到。
- `Promise` 兑现或拒绝之后，同一个 `BiometricPrompt` 可以再调 `authenticate()`，再弹一次对话框。
- 不先调 [`canAuthenticate()`](../biometric-manager/canauthenticate.md) 也可以：不能验证时 `Promise` 拒绝成 `NotSupportedError`。

## 示例

### 验证通过才往下走

```js
/** @param {Activity} activity */
async function confirmPayment(activity) {
  const prompt = new BiometricPrompt({
    title: '确认付款',
    allowedAuthenticators: ['biometricStrong', 'deviceCredential'],
  });
  try {
    const { authenticationType } = await prompt.authenticate(activity);
    console.log('已确认', authenticationType);
    return true;
  } catch (err) {
    if (!(err instanceof DOMException)) throw err;
    const cause = /** @type {BiometricPromptError | undefined} */ (err.cause);
    console.log('没有确认', err.name, cause === undefined ? '' : cause.code);
    return false;
  }
}
```

**效果**

- 调 `confirmPayment(activity)` 弹出验证对话框。
- 用户用强生物识别通过，控制台输出 `已确认 biometric`；改用锁屏密码通过，输出 `已确认 deviceCredential`。
- 用户按返回键，输出 `没有确认 NotAllowedError userCanceled`。

### 30 秒没验证就关掉

```js
/** @param {Activity} activity */
async function unlockWithTimeout(activity) {
  const prompt = new BiometricPrompt({ title: '解锁', negativeButtonText: '取消' });
  try {
    await prompt.authenticate(activity, { signal: AbortSignal.timeout(30000) });
    console.log('已解锁');
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError' && err.cause === undefined) {
      console.log('30 秒没有验证，关掉了');
    }
  }
}
```

**效果**：调 `unlockWithTimeout(activity)` 弹出对话框，用户 30 秒内什么都没做，对话框关掉，控制台输出 `30 秒没有验证，关掉了`。

`AbortSignal.timeout()` 的 `reason` 是 `name` 为 `'TimeoutError'` 的 `DOMException`。系统自己等太久的 `'timeout'` 也是 `TimeoutError`，两者用有没有 `cause` 分开。

### 写错时

```js
/** @param {Activity} activity */
function showTwice(activity) {
  const prompt = new BiometricPrompt({ title: '验证身份', negativeButtonText: '取消' });
  prompt.authenticate(activity).catch(() => {});
  try {
    prompt.authenticate(activity);
  } catch (err) {
    if (err instanceof DOMException) console.log(err.name);
  }
}
```

**效果**：调 `showTwice(activity)` 弹出一个对话框，控制台输出 `InvalidStateError`：第一个对话框还弹着。

## 对应的 Android API

`BiometricPrompt.authenticate(CancellationSignal, Executor, AuthenticationCallback)`。Java 的结果分在回调的几个方法里：

- `onAuthenticationSucceeded(result)`：这里 `Promise` 兑现。`result.getAuthenticationType()` 的 `AUTHENTICATION_RESULT_TYPE_BIOMETRIC`、`AUTHENTICATION_RESULT_TYPE_DEVICE_CREDENTIAL` 是 `'biometric'`、`'deviceCredential'`。
- `onAuthenticationError(errorCode, errString)`：这里 `Promise` 被拒绝。`cause.code` 是 Java 的 `BIOMETRIC_ERROR_…` 常量去掉前缀的驼峰名字（`BIOMETRIC_ERROR_USER_CANCELED` 是 `'userCanceled'`），`cause.message` 是 `errString`。
- 关掉按钮的监听器：这里 `Promise` 被拒绝，`cause.code` 是 `'negativeButton'`。
- `onAuthenticationFailed()`、`onAuthenticationHelp()`：这里是 [`authenticationfailed`](authenticationfailed-event.md)、[`authenticationhelp`](authenticationhelp-event.md) 事件。

Java 用 `CancellationSignal.cancel()` 取消，这里用 `AbortSignal`。Java 在 `new BiometricPrompt.Builder(context)` 时给 `Context`；这里创建时不给，弹对话框时给页面。

## 参见

- [用指纹、人脸或锁屏密码验证用户](../../guides/biometrics.md)
- [`BiometricManager.canAuthenticate()`](../biometric-manager/canauthenticate.md)：先查能不能验证
- [`AbortController`](../abort-controller.md)：用代码关掉对话框
- [`DOMException`](../dom-exception.md)
