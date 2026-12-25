---
type: reference
native: "android.hardware.biometrics.BiometricPrompt.AuthenticationCallback#onAuthenticationHelp"
---

# `BiometricHelpEvent`：`helpCode` 属性

**`helpCode`** 只读属性说明传感器读的时候出了什么情况，App 按它决定要不要给用户额外的指引。

## 值

字符串，下面的一个名字：

| 值 | 意思 |
| --- | --- |
| `'acquiredGood'` | 读到的图像是好的 |
| `'acquiredPartial'` | 只读到手指的一部分，要把手指按满传感器 |
| `'acquiredInsufficient'` | 图像太模糊，读不出来：手指可能太干、太湿，或者传感器脏了 |
| `'acquiredImagerDirty'` | 传感器上有脏东西，要擦干净 |
| `'acquiredTooSlow'` | 手指动得太慢。要划过去的那种传感器才有 |
| `'acquiredTooFast'` | 手指动得太快，或者抬起得太快 |
| `'acquiredVendor'` | 手机厂商自己定义的提示，看 [`helpString`](helpstring.md)；比这个运行时新的 Android 给的提示也是它 |

- 只读。给它赋值抛 `TypeError`。
- 用 [`new`](constructor.md) 创建时必须给，没有默认值。

## 示例

```js
/** @param {BiometricPrompt} prompt */
function watchSensor(prompt) {
  prompt.addEventListener('authenticationhelp', (e) => {
    if (e.helpCode === 'acquiredImagerDirty') console.log('请先擦一擦指纹传感器');
  });
}
const prompt = new BiometricPrompt({ title: '解锁', negativeButtonText: '取消' });
watchSensor(prompt);
prompt.dispatchEvent(new BiometricHelpEvent('authenticationhelp', { helpCode: 'acquiredImagerDirty' }));
```

**结果**：控制台输出 `请先擦一擦指纹传感器`。最后一行是自己派发的事件；真的弹出对话框后，系统报告传感器脏了时也会输出这句话。

## 对应的 Android API

`AuthenticationCallback.onAuthenticationHelp()` 的参数 `helpCode`：Java 是 `BiometricPrompt.BIOMETRIC_ACQUIRED_GOOD` 这类整数常量，这里是去掉 `BIOMETRIC_` 前缀的驼峰名字，`BIOMETRIC_ACQUIRED_IMAGER_DIRTY` 是 `'acquiredImagerDirty'`。厂商自己定义的码和运行时不认识的码，都是 `'acquiredVendor'`。

## 参见

- [`helpString`](helpstring.md)：系统给用户的那句话
- [`authenticationhelp`](../biometric-prompt/authenticationhelp-event.md)
- [`BiometricHelpEvent`](../biometric-help-event.md)
