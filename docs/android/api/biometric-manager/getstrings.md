---
type: reference
native: "android.hardware.biometrics.BiometricManager#getStrings"
---

# `BiometricManager`：`getStrings()` 方法

**`getStrings()`** 方法返回系统怎么称呼给的这几种验证方式：按钮上写什么、请用户验证时说什么、设置项叫什么。App 自己做「用指纹登录」这类按钮或设置项时用它，说法和系统的一样，也跟着手机的语言。

> **注意**：从 Android 12 起才有这个方法。Android 11 上没有它，用之前先判断 `manager.getStrings !== undefined`。

## 语法

```
getStrings(authenticators)
```

### 参数

**`authenticators`**

验证方式的数组，和 [`canAuthenticate()`](canauthenticate.md) 的一样：`'biometricStrong'`、`'biometricWeak'`、`'deviceCredential'`，Android 16 起还有 `'identityCheck'`。别的可迭代对象（比如 `Set`）也行，字符串不算。

### 返回值

一个冻结的对象，有下面三个成员，每个是字符串或 `null`：

| 成员 | 意思 |
| --- | --- |
| `buttonLabel` | 一个点了就开始验证的按钮上写的字 |
| `promptMessage` | 请用户验证时显示的一句话 |
| `settingName` | 一个「在 App 里打开这种验证」的设置项的名字 |

- 系统给不出某一项时，那一项是 `null`。
- 文字是系统按给的验证方式挑的，用手机的语言。
- 每次调用都向系统问一次，返回一个新的对象。

### 异常

和 [`canAuthenticate()`](canauthenticate.md) 一样，报错原文里的方法名是 `getStrings`：

**`TypeError`**

- 没传参数：`Failed to execute 'getStrings' on 'BiometricManager': 1 argument required, but only 0 present.`
- `authenticators` 不是数组或别的可迭代对象：`Failed to execute 'getStrings' on 'BiometricManager': authenticators: expected an array of authenticator names, got "biometricWeak"`
- 有一个名字不认识：`Failed to execute 'getStrings' on 'BiometricManager': authenticators has no value "face"; expected one of: biometricStrong / biometricWeak / deviceCredential / identityCheck`
- 没在 `nacre.config.json` 里声明 `android.permission.USE_BIOMETRIC`：`Failed to execute 'getStrings' on 'BiometricManager': "android.permission.USE_BIOMETRIC" is not declared in the App's manifest; add it to "permissions" in nacre.config.json`

**`RangeError`**

- `authenticators` 是空的：`Failed to execute 'getStrings' on 'BiometricManager': authenticators: at least one authenticator name is required`

## 示例

### 按钮上用系统的说法

```js
const manager = application.biometricManager;
const button = new TextView();
button.text = '验证身份';
if (manager.getStrings !== undefined) {
  const strings = manager.getStrings(['biometricWeak', 'deviceCredential']);
  if (strings.buttonLabel !== null) button.text = strings.buttonLabel;
}
console.log(button.text);
```

**效果**：Android 12 起，`button` 上是系统给的按钮文字，跟着手机的语言；Android 11 上，或者系统给不出时，是 `验证身份`。控制台输出按钮上的字。

### 看看三项都是什么

```js
const manager = application.biometricManager;
if (manager.getStrings !== undefined) {
  const strings = manager.getStrings(['biometricStrong']);
  console.log(Object.isFrozen(strings), strings.buttonLabel, strings.promptMessage, strings.settingName);
}
```

**结果**：Android 12 起，控制台先输出 `true`，后面是三项文字，给不出的是 `null`。

## 对应的 Android API

`BiometricManager.getStrings(int authenticators)`，返回一个 `BiometricManager.Strings` 对象，三个值要分别调 `getButtonLabel()`、`getPromptMessage()`、`getSettingName()` 取。这里直接返回一个冻结的普通对象，三个成员就是这三个值。验证方式的写法见 [`canAuthenticate()`](canauthenticate.md#对应的-android-api)。

## 参见

- [`canAuthenticate()`](canauthenticate.md)：这几种方式能不能用
- [`BiometricManager`](../biometric-manager.md)
