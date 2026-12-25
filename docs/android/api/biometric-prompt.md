---
type: reference
native: android.hardware.biometrics.BiometricPrompt
status: partial
---

# `BiometricPrompt`

**`BiometricPrompt`** 表示系统的验证对话框：请用户用指纹、人脸或者锁屏密码证明自己是手机的主人。对话框由系统画，盖在页面上面，各个 App 弹出来的样子一样；App 能定的只有标题、副标题、说明、关掉按钮上的字和允许哪些验证方式。

用 [`new BiometricPrompt()`](biometric-prompt/constructor.md) 建一个，这些选项建的时候定下，之后不能改。建出来什么都不显示，调 [`authenticate()`](biometric-prompt/authenticate.md) 才在一个页面（[`Activity`](activity.md)）上弹出对话框，返回的 `Promise` 在用户验证通过时兑现，在用户关掉对话框、验证不了时拒绝。同一个 `BiometricPrompt` 可以反复调 `authenticate()`，但同一时刻只能弹一个对话框。

调 `authenticate()` 之前，App 要在 `nacre.config.json` 的 `permissions` 里声明 `android.permission.USE_BIOMETRIC`。建 `BiometricPrompt` 本身不需要。

**继承关系**：[`EventTarget`](event-target.md) → `BiometricPrompt`

先查能不能验证、验证不通过时怎么办，见指南[用指纹、人脸或锁屏密码验证用户](../guides/biometrics.md)。

## 构造函数

[`BiometricPrompt()`](biometric-prompt/constructor.md)

用一个选项对象创建一个 `BiometricPrompt`。`title` 必须给；不允许锁屏密码时，`negativeButtonText` 也必须给。

## 实例属性

全部只读，读到的是创建时给的值，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`title`](biometric-prompt/title.md) <small>只读</small> | 对话框的标题 |
| [`subtitle`](biometric-prompt/subtitle.md) <small>只读</small> | 标题下面的一行字 |
| [`description`](biometric-prompt/description.md) <small>只读</small> | 更长的说明 |
| [`negativeButtonText`](biometric-prompt/negativebuttontext.md) <small>只读</small> | 关掉对话框的按钮上的字；允许锁屏密码时是 `null` |
| [`allowedAuthenticators`](biometric-prompt/allowedauthenticators.md) <small>只读</small> | 允许用哪些方式验证 |
| [`isConfirmationRequired`](biometric-prompt/isconfirmationrequired.md) <small>只读</small> | 人脸认出来之后要不要再点一下确认 |

## 实例方法

还继承 [`EventTarget`](event-target.md) 的 [`addEventListener()`](event-target/addeventlistener.md)、[`removeEventListener()`](event-target/removeeventlistener.md)、[`dispatchEvent()`](event-target/dispatchevent.md)。

| 方法 | 说明 |
| --- | --- |
| [`authenticate()`](biometric-prompt/authenticate.md) | 在一个页面上弹出验证对话框，用户验证通过时兑现 |

## 事件

对话框弹着时派发在 `BiometricPrompt` 上：

| 事件 | 什么时候派发 |
| --- | --- |
| [`authenticationfailed`](biometric-prompt/authenticationfailed-event.md) | 用户试了一次，没被认出来；对话框还在 |
| [`authenticationhelp`](biometric-prompt/authenticationhelp-event.md) | 传感器读的时候，系统提示用户该怎么做，比如把手指按稳 |

## 关掉按钮和锁屏密码

对话框上总有一条让用户不验证就离开的路，两种之中选一种：

- **关掉按钮**：`allowedAuthenticators` 里没有 `'deviceCredential'` 时，必须给 `negativeButtonText`。对话框上有一个写着这些字的按钮，用户点它，`authenticate()` 的 `Promise` 被拒绝。字写成用户接下来能做的事，比如「用密码登录」，App 收到拒绝后转去自己的密码登录。
- **锁屏密码**：`allowedAuthenticators` 里有 `'deviceCredential'` 时，不能给 `negativeButtonText`。对话框上有一个改用锁屏密码的入口，用户输对 PIN、图案或密码也算验证通过。

## 示例

### 点按钮时验证身份

从空白 App 开始。先在 `nacre.config.json` 里声明权限：

```json
{
  "permissions": ["android.permission.USE_BIOMETRIC"]
}
```

然后在 `main.js` 里，用户点按钮时弹出验证对话框：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const prompt = new BiometricPrompt({
    title: '验证身份',
    subtitle: '查看余额前先确认是你本人',
    negativeButtonText: '用密码登录',
  });
  const button = new TextView();
  button.text = '查看余额';
  button.textSize = 24;
  button.paddingTop = 80;
  button.paddingStart = 24;
  button.addEventListener('click', async () => {
    try {
      const result = await prompt.authenticate(activity);
      console.log('验证通过', result.authenticationType);
    } catch (err) {
      if (!(err instanceof DOMException)) throw err;
      const cause = /** @type {BiometricPromptError | undefined} */ (err.cause);
      console.log('没有通过', err.name, cause === undefined ? '' : cause.code);
    }
  });
  activity.contentView = button;
});
```

**效果**

- 用户点「查看余额」，弹出系统的验证对话框，上面有「用密码登录」按钮。
- 用户用录入过的指纹验证，对话框关掉，控制台输出 `验证通过 biometric`。
- 用户点「用密码登录」，对话框关掉，控制台输出 `没有通过 NotAllowedError negativeButton`。
- 用户按返回键，对话框关掉，控制台输出 `没有通过 NotAllowedError userCanceled`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new BiometricPrompt.Builder(context).setTitle(t).setNegativeButton(text, executor, listener).build()` | `new BiometricPrompt({ title: t, negativeButtonText: text })` |
| `builder.setSubtitle(s)`、`builder.setDescription(d)` | `subtitle: s`、`description: d` |
| `builder.setAllowedAuthenticators(BIOMETRIC_STRONG \| DEVICE_CREDENTIAL)` | `allowedAuthenticators: ['biometricStrong', 'deviceCredential']` |
| `builder.setConfirmationRequired(false)` | `isConfirmationRequired: false` |
| `prompt.getTitle()` 等 | `prompt.title` 等 |
| `prompt.authenticate(cancellationSignal, executor, callback)` | `prompt.authenticate(activity, { signal })` |
| `cancellationSignal.cancel()` | `controller.abort()` |
| `callback.onAuthenticationSucceeded(result)` | `Promise` 兑现成 `{ authenticationType }` |
| `callback.onAuthenticationError(errorCode, errString)` | `Promise` 被拒绝，错误的 `cause.code`、`cause.message` |
| 关掉按钮的 `DialogInterface.OnClickListener` | `Promise` 被拒绝，`cause.code` 是 `'negativeButton'` |
| `callback.onAuthenticationFailed()` | `authenticationfailed` 事件 |
| `callback.onAuthenticationHelp(helpCode, helpString)` | `authenticationhelp` 事件 |

Java 的 `Builder` 要一个 `Context`，这里建的时候不要页面，弹对话框时才给。

## 参见

- [用指纹、人脸或锁屏密码验证用户](../guides/biometrics.md)
- [`BiometricManager`](biometric-manager.md)：先查能不能验证
- [`BiometricHelpEvent`](biometric-help-event.md)：`authenticationhelp` 的事件对象
- [`AbortController`](abort-controller.md)：用代码关掉对话框
