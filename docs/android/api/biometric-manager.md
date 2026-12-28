---
type: reference
native: android.hardware.biometrics.BiometricManager
status: partial
---

# `BiometricManager`

**`BiometricManager`** 表示 Android 的生物识别与系统认证能力：检查当前设备能不能用指纹、人脸或锁屏密码验证身份，读取系统对这些认证方式的本地化文案与上次认证时间，以及弹出系统生物识别对话框请用户完成验证。整个 App 只有一个实例，从 [`application.biometricManager`](application.md) 拿到。

调用这里的方法之前，需要在项目的 `nacre.config.json` 的 `permissions` 里声明 `android.permission.USE_BIOMETRIC`。

**继承关系**：[`EventTarget`](event-target.md) → `BiometricManager`

怎么检查设备能力、发起认证并处理取消与错误，见指南[用指纹、人脸或锁屏密码验证用户](../guides/biometrics.md)。

## 构造函数

不能用 `new` 创建。`new BiometricManager()` 抛 `TypeError`。通过 [`application.biometricManager`](application.md) 获取，每次读取返回同一个对象。

## 实例方法

还继承 [`EventTarget`](event-target.md) 的 [`addEventListener()`](event-target/addeventlistener.md)、[`removeEventListener()`](event-target/removeeventlistener.md) 和 [`dispatchEvent()`](event-target/dispatchevent.md)。

| 方法 | 说明 |
| --- | --- |
| `canAuthenticate(authenticators)` | 检查给定认证方式组合当前是否可用，返回状态字符串 |
| `getStrings(authenticators)` | 获取系统对给定认证方式组合的本地化文案（`buttonLabel`、`promptMessage`、`settingName`）；Android 12 以下各项返回 `null` |
| `getLastAuthenticationTime(authenticators)` | 获取用户上次使用给定认证方式通过验证的 Unix 毫秒时间戳（`Date.now()` 同源时钟），无记录或 Android 15 以下返回 `null` |
| `authenticate(options, signal?)` | 弹出系统生物识别认证对话框，返回 `Promise<BiometricAuthResult>` |
| `cancelAuthentication(token)` | 按内部会话 token 取消正在进行的认证；常规取消请通过 `AbortSignal` |

### `canAuthenticate(authenticators)`

查询 `authenticators` 数组指定的认证方式当前是否可用，不弹出任何界面。

- `authenticators`：`BiometricAuthenticator[]`，支持 `'biometricStrong'`、`'biometricWeak'`、`'deviceCredential'`、`'identityCheck'`。传入未知字符串抛 `TypeError`。
- **返回值**：以下状态字符串之一：

| 状态 | 含义 |
| --- | --- |
| `'success'` | 至少一种指定的认证方式可用 |
| `'errorHwUnavailable'` | 硬件暂时不可用 |
| `'errorNoneEnrolled'` | 用户未录入生物特征或未设置锁屏密码 |
| `'errorNoHardware'` | 设备缺少所需硬件 |
| `'errorSecurityUpdateRequired'` | 存在安全漏洞，需要系统安全更新 |
| `'errorIdentityCheckNotActive'` | 身份检查当前未启用（Android 16 起） |
| `'errorNotEnabledForApps'` | 系统禁止应用使用生物识别（Android 16 起） |
| `'errorUnknown'` | 其他未知状态 |

### `getStrings(authenticators)`

返回冻结对象 `{ buttonLabel, promptMessage, settingName }`，各字段为 `string | null`。Android 12（API 31）以下或系统无法提供时对应字段为 `null`。

### `getLastAuthenticationTime(authenticators)`

返回上次使用 `authenticators` 中任一方式通过系统认证的 Unix 毫秒时间戳（`number | null`）。无记录或系统低于 Android 15（API 35）时返回 `null`。

### `authenticate(options, signal?)`

弹出系统认证对话框（`android.hardware.biometrics.BiometricPrompt`），用户完成验证后以 `{ authenticationType: 'biometric' | 'deviceCredential' }` 兑现；取消、失败或参数错误时拒绝。

`options` 字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `title` | `string` | 必填且不能为空白；否则拒绝为 `TypeError` |
| `subtitle` | `string \| null` | 可选，对话框副标题 |
| `description` | `string \| null` | 可选，详细说明文字 |
| `negativeButtonText` | `string \| null` | 取消按钮文字；`allowedAuthenticators` 不含 `'deviceCredential'` 时**必填且非空**，含 `'deviceCredential'` 时**禁止传入**（否则均拒绝为 `TypeError`） |
| `confirmationRequired` | `boolean` | 人脸等被动认证识别后是否需要用户再次确认，默认 `true` |
| `allowedAuthenticators` | `BiometricAuthenticator[]` | 允许的认证方式数组，默认 `['biometricWeak']` |
| `activity` | `Activity \| null` | 承载对话框的 [`Activity`](activity.md)；省略或为 `null` 时使用当前前台 `Activity`，若无前台页面则拒绝为 `InvalidStateError` |
| `signal` | `AbortSignal \| null` | 可选的 [`AbortSignal`](abort-signal.md)；也可作为第二个参数 `signal` 传入（第二个参数优先） |

认证未能完成时，`Promise` 以带 `.name` 和 `.code` 的 [`DOMException`](dom-exception.md) 拒绝：

| `err.name` | `err.code` | 说明 |
| --- | --- | --- |
| `'AbortError'` | `'canceled'` / `'userCanceled'` | 通过 `AbortSignal` 取消、系统取消，或用户主动关闭 / 点击取消按钮 |
| `'NotAllowedError'` | `'noBiometrics'` / `'noDeviceCredential'` / `'notEnabledForApps'` | 未录入生物特征、未设锁屏密码或应用被禁止使用 |
| `'NotSupportedError'` | `'hwNotPresent'` | 设备无生物识别硬件 |
| `'NotReadableError'` | `'hwUnavailable'` | 传感器硬件暂不可用 |
| `'OperationError'` | `'unableToProcess'` | 传感器无法处理本次图像 |
| `'TimeoutError'` | `'timeout'` | 认证超时 |
| `'QuotaExceededError'` | `'noSpace'` | 设备存储空间不足 |
| `'SecurityError'` | `'lockout'` / `'lockoutPermanent'` / `'securityUpdateRequired'` / `'identityCheckNotActive'` | 失败次数过多被锁定、需要安全更新或身份检查未激活 |
| `'InvalidStateError'` | `'noForegroundActivity'` | 没有可用作宿主的前台 `Activity` |
| `'UnknownError'` | `'unknown'` | 其他错误 |

## 事件

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `authhelp` | [`BiometricAuthHelpEvent`](biometric-auth-help-event.md) | 传感器采集过程中系统给出操作提示时（如手指移动过快） |

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView(activity);
  button.text = '查看余额';
  button.setTextSize(0, 48);
  button.setPadding(32, 80, 32, 32);

  const bm = application.biometricManager;
  bm.addEventListener('authhelp', (ev) => {
    console.log('提示:', ev.helpCode, ev.helpString);
  });

  button.addEventListener('click', async () => {
    const status = bm.canAuthenticate(['biometricWeak']);
    if (status !== 'success') {
      console.log('不能用生物识别', status);
      return;
    }
    try {
      const result = await bm.authenticate({
        title: '验证身份',
        subtitle: '查看余额前请先确认本人操作',
        negativeButtonText: '取消',
        activity,
      });
      console.log('验证通过', result.authenticationType);
    } catch (err) {
      if (err instanceof DOMException) console.log('没有通过', err.name, err.code);
    }
  });

  activity.setContentView(button);
});
```

## 对应的 Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(BiometricManager.class)` | `application.biometricManager` |
| `bm.canAuthenticate(Authenticators.BIOMETRIC_WEAK)` | `bm.canAuthenticate(['biometricWeak'])` |
| `bm.getStrings(Authenticators.BIOMETRIC_STRONG \| Authenticators.DEVICE_CREDENTIAL)` | `bm.getStrings(['biometricStrong', 'deviceCredential'])` |
| `bm.getLastAuthenticationTime(Authenticators.BIOMETRIC_STRONG)` | `bm.getLastAuthenticationTime(['biometricStrong'])` |
| `new BiometricPrompt.Builder(activity)…build().authenticate(…)` | `bm.authenticate({ title, negativeButtonText, activity }, signal)` |
| `AuthenticationCallback.onAuthenticationHelp(helpCode, helpString)` | `bm.addEventListener('authhelp', …)` |

## 参见

- [用指纹、人脸或锁屏密码验证用户](../guides/biometrics.md)
- [`BiometricAuthHelpEvent`](biometric-auth-help-event.md)：`authhelp` 的事件对象
- [`Application`](application.md)：`biometricManager` 挂在它上面
- [`AbortSignal`](abort-signal.md)：取消认证弹窗
- [配置 App](../guides/project-config.md#声明权限)：在 `nacre.config.json` 里声明权限
