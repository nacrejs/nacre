---
type: reference
native: android.hardware.biometrics.BiometricManager
status: partial
---

# `BiometricManager`

**`BiometricManager`** 表示这台手机上验证用户身份的能力：App 现在能不能用指纹、人脸或者锁屏密码确认用户是手机的主人，系统怎么称呼这些验证方式，用户上一次验证通过是什么时候。整个 App 只有一个，从 [`application.biometricManager`](application/biometricmanager.md) 拿到。

生物识别是用身体特征确认用户是谁，Android 上是指纹和人脸。锁屏密码是用户解锁手机用的 PIN、图案或密码。`BiometricManager` 只回答「能不能验证」，不弹任何界面；真的请用户验证，用 [`BiometricPrompt`](biometric-prompt.md) 弹出系统的验证对话框。

调用这里的方法之前，App 要在 `nacre.config.json` 的 `permissions` 里声明 `android.permission.USE_BIOMETRIC`。它是普通权限：声明了，装上 App 就有，不用向用户申请。没声明时每个方法都抛 `TypeError`。读 `application.biometricManager` 本身不需要这个权限。

**继承关系**：[`EventTarget`](event-target.md) → `BiometricManager`

怎么请用户验证身份、验证不通过时怎么办，见指南[用指纹、人脸或锁屏密码验证用户](../guides/biometrics.md)。

## 构造函数

不能用 `new` 创建。`new BiometricManager()` 抛 `TypeError`。用 [`application.biometricManager`](application/biometricmanager.md)，每次读到的是同一个对象。

## 实例方法

较新的 Android 才有的方法，更老的系统上没有（`'getStrings' in manager` 是 `false`），用之前先判断。

| 方法 | 说明 |
| --- | --- |
| [`canAuthenticate()`](biometric-manager/canauthenticate.md) | 这几种验证方式现在能不能用，不能用时给出原因 |
| [`getStrings()`](biometric-manager/getstrings.md) | 系统怎么称呼这几种验证方式，给 App 自己的按钮和设置项用。Android 12 起 |
| [`getLastAuthenticationTime()`](biometric-manager/getlastauthenticationtime.md) | 用户上一次用这几种方式验证通过的时刻。Android 15 起 |

## 事件

没有事件。用户录入、删除指纹，设置、去掉锁屏密码时，系统不通知 App。要用的时候再调一次 `canAuthenticate()`，比如在页面的 [`resume`](activity/resume-event.md) 事件里。

## 验证方式

每个方法都收一个验证方式的数组。数组里写几个，就是这几种之中用哪一种都行。

| 名字 | 意思 |
| --- | --- |
| `'biometricStrong'` | 强生物识别：系统评为「强」的指纹或人脸 |
| `'biometricWeak'` | 任何生物识别：「强」的和「弱」的都算 |
| `'deviceCredential'` | 锁屏密码：PIN、图案或密码 |
| `'identityCheck'` | 身份检查。Android 16 起，更老的系统上写这个名字抛 `TypeError` |

Android 按防伪能力把手机上的指纹、人脸分成「强」和「弱」两级。哪一种属于哪一级由手机决定，App 改不了。保护付款、查看密码这类敏感操作时，用 `'biometricStrong'`。

身份检查是 Android 16 起的一项系统设置：用户打开它之后，手机不在用户设的信任地点（比如家里）时，只能用强生物识别验证，不能用锁屏密码代替。

## 示例

### 先查能不能用，再请用户验证

从空白 App 开始。先在 `nacre.config.json` 里声明权限：

```json
{
  "permissions": ["android.permission.USE_BIOMETRIC"]
}
```

然后在 `main.js` 里，页面上放一个按钮，用户点它时先查能不能用指纹或人脸，能用再弹出验证对话框：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView();
  button.text = '查看余额';
  button.textSize = 24;
  button.paddingTop = 80;
  button.paddingStart = 24;
  button.addEventListener('click', async () => {
    const status = application.biometricManager.canAuthenticate(['biometricWeak']);
    if (status !== 'success') {
      console.log('不能用生物识别', status);
      return;
    }
    const prompt = new BiometricPrompt({ title: '验证身份', negativeButtonText: '取消' });
    try {
      const result = await prompt.authenticate(activity);
      console.log('验证通过', result.authenticationType);
    } catch (err) {
      if (err instanceof DOMException) console.log('没有通过', err.name);
    }
  });
  activity.contentView = button;
});
```

**效果**

- 手机没有录入任何指纹、人脸时，点「查看余额」，控制台输出 `不能用生物识别 errorNoneEnrolled`，不弹对话框。
- 录入了时，点「查看余额」，弹出系统的验证对话框，上面有「取消」按钮。
- 用户用录入过的指纹验证，对话框关掉，控制台输出 `验证通过 biometric`。
- 用户点对话框上的「取消」，控制台输出 `没有通过 NotAllowedError`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(BiometricManager.class)` | `application.biometricManager` |
| `bm.canAuthenticate(Authenticators.BIOMETRIC_WEAK)` | `bm.canAuthenticate(['biometricWeak'])` |
| `bm.getStrings(Authenticators.BIOMETRIC_STRONG \| Authenticators.DEVICE_CREDENTIAL)` | `bm.getStrings(['biometricStrong', 'deviceCredential'])` |
| `bm.getLastAuthenticationTime(Authenticators.BIOMETRIC_STRONG)` | `bm.getLastAuthenticationTime(['biometricStrong'])`（和 `performance.now()` 同一个钟） |

Java 的验证方式是 `Authenticators` 的整数常量按位或起来的，这里是名字的数组。Java 没声明 `USE_BIOMETRIC` 时抛 `SecurityException`，这里当场抛 `TypeError`。

## 参见

- [用指纹、人脸或锁屏密码验证用户](../guides/biometrics.md)
- [`BiometricPrompt`](biometric-prompt.md)：系统的验证对话框
- [`Application`](application.md)：`biometricManager` 挂在它上面
- [配置 App](../guides/project-config.md#声明权限)：在 `nacre.config.json` 里声明权限
