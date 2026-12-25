---
type: reference
native: "android.hardware.biometrics.BiometricManager#getLastAuthenticationTime"
---

# `BiometricManager`：`getLastAuthenticationTime()` 方法

**`getLastAuthenticationTime()`** 方法返回用户上一次用给的这几种方式验证通过的时刻。App 用它判断用户是不是刚验证过：刚验证过就不再弹对话框。

> **注意**：从 Android 15 起才有这个方法。Android 14 及以下没有它，用之前先判断 `manager.getLastAuthenticationTime !== undefined`。

## 语法

```
getLastAuthenticationTime(authenticators)
```

### 参数

**`authenticators`**

验证方式的数组，只收下面两个名字，写几个就是这几种之中最近的一次：

| 名字 | 意思 |
| --- | --- |
| `'biometricStrong'` | 强生物识别：系统评为「强」的指纹或人脸 |
| `'deviceCredential'` | 锁屏密码：PIN、图案或密码 |

别的可迭代对象（比如 `Set`）也行，字符串不算。

### 返回值

一个数，或者 `null`：

- 数：上一次验证通过的时刻，单位毫秒，和 [`performance.now()`](../performance/now.md) 同一个钟。`performance.now() - 返回值` 就是过去了多少毫秒。
- 验证发生在这个 App 启动之前时，是负数。
- 没有验证通过的记录时，是 `null`。

返回的数不会大于调用时的 `performance.now()`。这是系统的记录，不只算这个 App 里的验证：用户用指纹或锁屏密码解锁手机也算。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'getLastAuthenticationTime' on 'BiometricManager': 1 argument required, but only 0 present.`
- `authenticators` 不是数组或别的可迭代对象：`Failed to execute 'getLastAuthenticationTime' on 'BiometricManager': authenticators: expected an array of authenticator names, got "biometricStrong"`
- 有一个名字不是验证方式：`Failed to execute 'getLastAuthenticationTime' on 'BiometricManager': authenticators has no value "face"; expected one of: biometricStrong / biometricWeak / deviceCredential / identityCheck`。Android 15 上列出的名字里没有 `identityCheck`。
- 名字是验证方式，但不是 `'biometricStrong'` 或 `'deviceCredential'`：`Failed to execute 'getLastAuthenticationTime' on 'BiometricManager': only 'biometricStrong' and 'deviceCredential' are accepted, got "biometricWeak"`
- 没在 `nacre.config.json` 里声明 `android.permission.USE_BIOMETRIC`：`Failed to execute 'getLastAuthenticationTime' on 'BiometricManager': "android.permission.USE_BIOMETRIC" is not declared in the App's manifest; add it to "permissions" in nacre.config.json`

**`RangeError`**

- `authenticators` 是空的：`Failed to execute 'getLastAuthenticationTime' on 'BiometricManager': authenticators: at least one authenticator name is required`

## 示例

### 30 秒内验证过就不再问

```js
const manager = application.biometricManager;

function verifiedRecently() {
  if (manager.getLastAuthenticationTime === undefined) return false;
  const last = manager.getLastAuthenticationTime(['biometricStrong', 'deviceCredential']);
  return last !== null && performance.now() - last < 30000;
}

console.log(verifiedRecently());
```

**效果**：Android 15 起，用户 30 秒内用强生物识别或锁屏密码验证通过过，控制台输出 `true`，否则输出 `false`。Android 14 及以下总是 `false`。

### 写错时

```js
const manager = application.biometricManager;
try {
  if (manager.getLastAuthenticationTime !== undefined) {
    // @ts-expect-error 只收 'biometricStrong' 和 'deviceCredential'
    manager.getLastAuthenticationTime(['biometricWeak']);
  }
} catch (err) {
  console.log(err instanceof TypeError);
}
```

**结果**：Android 15 起，控制台输出 `true`。

## 对应的 Android API

`BiometricManager.getLastAuthenticationTime(int authenticators)`。Java 返回 `SystemClock.elapsedRealtime()` 上的时刻，没有记录时返回 `BIOMETRIC_NO_AUTHENTICATION`；这里换算到 `performance.now()` 的钟上，没有记录时是 `null`。Java 收到 `BIOMETRIC_STRONG`、`DEVICE_CREDENTIAL` 以外的验证方式时抛 `IllegalArgumentException`，这里当场抛 `TypeError`。

## 参见

- [`BiometricManager`](../biometric-manager.md)
- [`performance.now()`](../performance/now.md)：同一个钟
- [用指纹、人脸或锁屏密码验证用户](../../guides/biometrics.md#刚验证过就不再问)
