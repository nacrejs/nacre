---
type: reference
native: "android.hardware.biometrics.BiometricPrompt.Builder#build"
---

# `BiometricPrompt()` 构造函数

**`BiometricPrompt()`** 构造函数用一个选项对象创建一个 [`BiometricPrompt`](../biometric-prompt.md)。创建时不弹对话框，也不向系统问任何东西，所以不需要声明权限，也不用等页面。

## 语法

```
new BiometricPrompt({ title, negativeButtonText })
new BiometricPrompt({ title, subtitle, description, negativeButtonText, allowedAuthenticators, isConfirmationRequired })
```

### 参数

**`options.title`**

必填。对话框的标题，对应 [`title`](title.md)。照 `String()` 转成字符串，转出来不能是空串；`null` 当成空串。

**`options.subtitle`**

可选。标题下面的一行字，对应 [`subtitle`](subtitle.md)。照 `String()` 转成字符串，`null` 和 `undefined` 得到 `null`。不给是 `null`。

**`options.description`**

可选。更长的说明，对应 [`description`](description.md)。转换和 `subtitle` 一样。不给是 `null`。

**`options.negativeButtonText`**

关掉对话框的按钮上的字，对应 [`negativeButtonText`](negativebuttontext.md)。照 `String()` 转成字符串，`null` 和 `undefined` 当没给。

- `allowedAuthenticators` 里没有 `'deviceCredential'` 时必填，不能是空串。
- `allowedAuthenticators` 里有 `'deviceCredential'` 时不能给。

**`options.allowedAuthenticators`**

可选。允许用哪些方式验证，对应 [`allowedAuthenticators`](allowedauthenticators.md)。一个数组，每项是下面的一个名字；别的可迭代对象（比如 `Set`）也行，字符串不算。同一个名字写两次当成一次。不给是 `['biometricWeak']`。

| 名字 | 意思 |
| --- | --- |
| `'biometricStrong'` | 强生物识别：系统评为「强」的指纹或人脸 |
| `'biometricWeak'` | 任何生物识别：「强」的和「弱」的都算 |
| `'deviceCredential'` | 锁屏密码：PIN、图案或密码 |
| `'identityCheck'` | 身份检查。Android 16 起 |

各个名字的详细含义见 [`BiometricManager`](../biometric-manager.md#验证方式)。

**`options.isConfirmationRequired`**

可选。人脸这类不用用户动手的方式认出来之后，要不要用户再点一下确认，对应 [`isConfirmationRequired`](isconfirmationrequired.md)。照 `Boolean()` 转换。不给是 `true`。

值是 `undefined` 的成员当作没给。

### 返回值

新建的 `BiometricPrompt`。

### 异常

**`TypeError`**

- 没传参数：`Failed to construct 'BiometricPrompt': 1 argument required, but only 0 present.`
- 参数不是对象，比如传了一个字符串：`Failed to construct 'BiometricPrompt': options must be an object, got "x"`
- 没给 `title`，或者参数是 `null`：`Failed to construct 'BiometricPrompt': options.title is required`
- `title` 是空串或 `null`：`Failed to construct 'BiometricPrompt': options.title is empty`
- `allowedAuthenticators` 不是数组或别的可迭代对象：`Failed to construct 'BiometricPrompt': options.allowedAuthenticators: expected an array of authenticator names, got "biometricWeak"`
- `allowedAuthenticators` 里有一个名字不认识：`Failed to construct 'BiometricPrompt': options.allowedAuthenticators has no value "iris"; expected one of: biometricStrong / biometricWeak / deviceCredential / identityCheck`。Android 15 及以下没有 `'identityCheck'`：写它也抛这个错，列出的名字里没有它。
- 不允许锁屏密码，又没给 `negativeButtonText` 或给了空串：`Failed to construct 'BiometricPrompt': options.negativeButtonText is required unless 'deviceCredential' is allowed`
- 允许锁屏密码，又给了 `negativeButtonText`：`Failed to construct 'BiometricPrompt': options.negativeButtonText cannot be set when 'deviceCredential' is allowed`
- 不带 `new`，当成函数调用。

**`RangeError`**

- `allowedAuthenticators` 是空的：`Failed to construct 'BiometricPrompt': options.allowedAuthenticators: at least one authenticator name is required`

## 示例

### 只用生物识别

```js
const prompt = new BiometricPrompt({ title: '验证身份', negativeButtonText: '取消' });
console.log(prompt.subtitle, prompt.description, prompt.allowedAuthenticators.join(','), prompt.isConfirmationRequired);
```

**结果**：控制台输出 `null null biometricWeak true`。

### 生物识别和锁屏密码都行

```js
const prompt = new BiometricPrompt({
  title: '确认付款',
  description: '向 example.com 付款 128.00 元',
  allowedAuthenticators: ['biometricStrong', 'deviceCredential'],
  isConfirmationRequired: true,
});
console.log(prompt.negativeButtonText);
```

**结果**：控制台输出 `null`。弹出来的对话框上没有关掉按钮，有改用锁屏密码的入口。

### 写错时

```js
try {
  new BiometricPrompt({ title: '验证身份' });
} catch (err) {
  console.log(err instanceof TypeError);
}
```

**结果**：控制台输出 `true`：没有允许锁屏密码，就要给 `negativeButtonText`。

## 对应的 Android API

`new BiometricPrompt.Builder(context)`，再调 `setTitle()`、`setSubtitle()`、`setDescription()`、`setNegativeButton(text, executor, listener)`、`setAllowedAuthenticators()`、`setConfirmationRequired()`，最后 `build()`。这里一个选项对象都包了，不要 `context`；关掉按钮不收监听器，用户点它时 [`authenticate()`](authenticate.md) 的 `Promise` 被拒绝。Java 在 `build()` 时检查标题和关掉按钮，抛 `IllegalArgumentException`；这里在创建时当场抛 `TypeError`。

## 参见

- [`BiometricPrompt`](../biometric-prompt.md)
- [`authenticate()`](authenticate.md)：弹出对话框
- [`BiometricManager.canAuthenticate()`](../biometric-manager/canauthenticate.md)：这些验证方式能不能用
