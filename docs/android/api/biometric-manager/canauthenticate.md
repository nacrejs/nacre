---
type: reference
native: "android.hardware.biometrics.BiometricManager#canAuthenticate"
---

# `BiometricManager`：`canAuthenticate()` 方法

**`canAuthenticate()`** 方法返回给的这几种验证方式现在能不能用：能用是 `'success'`，不能用是原因。它不弹任何界面。

## 语法

```
canAuthenticate(authenticators)
```

### 参数

**`authenticators`**

验证方式的数组，每项是下面的一个名字。写几个，就是问这几种之中有没有一种能用。别的可迭代对象（比如 `Set`）也行，字符串不算。同一个名字写两次当成一次。

| 名字 | 意思 |
| --- | --- |
| `'biometricStrong'` | 强生物识别：系统评为「强」的指纹或人脸 |
| `'biometricWeak'` | 任何生物识别：「强」的和「弱」的都算 |
| `'deviceCredential'` | 锁屏密码：PIN、图案或密码 |
| `'identityCheck'` | 身份检查。Android 16 起 |

各个名字的详细含义见 [`BiometricManager`](../biometric-manager.md#验证方式)。

### 返回值

一个字符串。每次调用都向系统问一次，结果是调用这一刻的。

| 值 | 意思 |
| --- | --- |
| `'success'` | 能用：用户可以用这几种方式之一验证 |
| `'errorNoHardware'` | 手机没有这几种验证方式要的硬件，比如没有指纹传感器 |
| `'errorHwUnavailable'` | 硬件有，但现在用不了，过一会儿再试 |
| `'errorNoneEnrolled'` | 用户没有录入指纹、人脸，或者没有设锁屏密码 |
| `'errorSecurityUpdateRequired'` | 传感器发现了安全漏洞，系统更新修好之前不能用 |
| `'errorIdentityCheckNotActive'` | 问的是 `'identityCheck'`，身份检查现在没有生效。Android 16 起 |
| `'errorNotEnabledForApps'` | 系统不允许在 App 里用生物识别验证用户。Android 16 起 |
| `'errorUnknown'` | 比这个运行时新的 Android 给了一个运行时不认识的原因 |

用户录入、删除指纹，设置、去掉锁屏密码时，系统不通知 App，所以没有变化事件。要用的时候再调一次，比如在页面的 [`resume`](../activity/resume-event.md) 事件里。

### 异常

下面这些在调用时当场抛出。

**`TypeError`**

- 没传参数：`Failed to execute 'canAuthenticate' on 'BiometricManager': 1 argument required, but only 0 present.`
- `authenticators` 不是数组或别的可迭代对象，比如传了一个字符串：`Failed to execute 'canAuthenticate' on 'BiometricManager': authenticators: expected an array of authenticator names, got "biometricWeak"`（`got` 后面是传进来的值）。
- 有一个名字不认识：`Failed to execute 'canAuthenticate' on 'BiometricManager': authenticators has no value "face"; expected one of: biometricStrong / biometricWeak / deviceCredential / identityCheck`。Android 15 及以下没有 `'identityCheck'`：传它也抛这个错，列出的名字里没有它。
- 没在 `nacre.config.json` 里声明 `android.permission.USE_BIOMETRIC`：`Failed to execute 'canAuthenticate' on 'BiometricManager': "android.permission.USE_BIOMETRIC" is not declared in the App's manifest; add it to "permissions" in nacre.config.json`

**`RangeError`**

- `authenticators` 是空的：`Failed to execute 'canAuthenticate' on 'BiometricManager': authenticators: at least one authenticator name is required`

## 说明

- `'success'` 说明现在可以弹出验证对话框，不说明用户一定能通过。
- 不调这个方法直接调 [`authenticate()`](../biometric-prompt/authenticate.md) 也可以：不能验证时 `authenticate()` 的 `Promise` 被拒绝。先调它的好处是能提前决定显不显示「用指纹登录」这类入口。

## 示例

### 能不能用指纹或人脸

```js
const status = application.biometricManager.canAuthenticate(['biometricWeak']);
console.log(status);
```

**结果**：手机录入了指纹时，控制台输出 `success`；没有录入任何指纹、人脸时，输出 `errorNoneEnrolled`。

### 生物识别和锁屏密码哪个都行

```js
const status = application.biometricManager.canAuthenticate(['biometricStrong', 'deviceCredential']);
console.log(status === 'success' ? '可以验证' : '不能验证：' + status);
```

**结果**：手机设了锁屏密码时，控制台输出 `可以验证`，有没有录入指纹都一样。

### 写错时

```js
try {
  // @ts-expect-error 'face' 不是验证方式的名字
  application.biometricManager.canAuthenticate(['face']);
} catch (err) {
  console.log(err instanceof TypeError);
}
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`BiometricManager.canAuthenticate(int authenticators)`。Java 的 `authenticators` 是 `Authenticators.BIOMETRIC_STRONG`、`BIOMETRIC_WEAK`、`DEVICE_CREDENTIAL`、`IDENTITY_CHECK` 按位或起来的整数，这里是名字的数组：`BIOMETRIC_STRONG | DEVICE_CREDENTIAL` 写成 `['biometricStrong', 'deviceCredential']`。Java 返回 `BIOMETRIC_SUCCESS`、`BIOMETRIC_ERROR_NO_HARDWARE` 这类整数常量，这里是去掉 `BIOMETRIC_` 前缀的驼峰名字：`BIOMETRIC_ERROR_NO_HARDWARE` 是 `'errorNoHardware'`。不带参数的 `canAuthenticate()` 在 Java 里已经废弃，这里必须给 `authenticators`。

## 参见

- [`BiometricManager`](../biometric-manager.md)
- [`BiometricPrompt`](../biometric-prompt.md)：能用时，用它请用户验证
- [用指纹、人脸或锁屏密码验证用户](../../guides/biometrics.md#先查能不能用)
