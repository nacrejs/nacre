---
type: reference
---

# `BiometricAuthHelpEvent`

**`BiometricAuthHelpEvent`** 是 [`BiometricManager`](biometric-manager.md) 上 [`authhelp`](biometric-manager.md#事件) 事件的事件对象，表示生物识别传感器采集期间系统给出的一条可恢复操作提示（例如手指移动过快或传感器需要擦拭）。

**继承关系**：[`Event`](event.md) → `BiometricAuthHelpEvent`

## 构造函数

```js
new BiometricAuthHelpEvent(type, init?)
```

- `type`：事件名字符串（通常为 `'authhelp'`）。
- `init`：可选对象，可传 `helpCode` 与 `helpString`。

## 实例属性

还继承 [`Event`](event.md) 的属性。以下属性均为只读：

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `helpCode` <small>只读</small> | `BiometricHelpCode` | 提示类别：`'acquiredGood'`、`'acquiredPartial'`、`'acquiredInsufficient'`、`'acquiredImagerDirty'`、`'acquiredTooSlow'`、`'acquiredTooFast'` 或 `'acquiredVendor'` |
| `helpString` <small>只读</small> | `string` | 系统给用户的本地化提示文案 |

## 示例

```js
const bm = application.biometricManager;
bm.addEventListener('authhelp', (e) => {
  console.log(e instanceof BiometricAuthHelpEvent, e.helpCode, e.helpString);
});
bm.dispatchEvent(new BiometricAuthHelpEvent('authhelp', {
  helpCode: 'acquiredTooFast',
  helpString: '手指移得太快',
}));
```

## 对应的 Android API

对应 `BiometricPrompt.AuthenticationCallback.onAuthenticationHelp(int helpCode, CharSequence helpString)` 的回调参数。

## 参见

- [`BiometricManager`](biometric-manager.md)
- [用指纹、人脸或锁屏密码验证用户](../guides/biometrics.md)
