---
type: reference
native: "android.hardware.biometrics.BiometricPrompt.AuthenticationCallback#onAuthenticationHelp"
---

# `BiometricHelpEvent`：`helpString` 属性

**`helpString`** 只读属性是系统给用户的一句话：告诉用户该怎么做，用手机的语言。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 运行时派发的事件里，是系统给的原话；系统没给时是 `''`。
- 用 [`new`](constructor.md) 创建时没给，是 `''`；给了 `null`，也是 `''`。
- 要按情况做不同的事时，看 [`helpCode`](helpcode.md)，不要比较这句话：它跟着手机的语言变。

## 示例

```js
const status = new TextView();
const prompt = new BiometricPrompt({ title: '解锁', negativeButtonText: '取消' });
prompt.addEventListener('authenticationhelp', (e) => {
  if (e.helpString !== '') status.text = e.helpString;
});
prompt.dispatchEvent(new BiometricHelpEvent('authenticationhelp', { helpCode: 'acquiredPartial', helpString: '请把手指按满传感器' }));
console.log(status.text);
```

**结果**：控制台输出 `请把手指按满传感器`。

## 对应的 Android API

`AuthenticationCallback.onAuthenticationHelp()` 的参数 `helpString`。Java 是 `CharSequence`，这里是字符串。

## 参见

- [`helpCode`](helpcode.md)
- [`BiometricHelpEvent`](../biometric-help-event.md)
