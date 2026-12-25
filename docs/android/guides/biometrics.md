# 用指纹、人脸或锁屏密码验证用户

这一篇讲怎么在用户查看余额、付款这类敏感操作之前，确认拿着手机的是手机的主人：在配置里声明权限，先查能不能验证，弹出系统的验证对话框，以及用户取消了、验证不了时怎么办。用到 [`BiometricManager`](../api/biometric-manager.md)、[`BiometricPrompt`](../api/biometric-prompt.md) 和 [`BiometricHelpEvent`](../api/biometric-help-event.md)。

几个词：

- **生物识别**：用身体特征确认用户是谁，Android 上是指纹和人脸。Android 按防伪能力把它们分成「强」和「弱」两级，哪一种属于哪一级由手机决定。
- **锁屏密码**：用户解锁手机用的 PIN、图案或密码。
- **验证对话框**：系统画的对话框，盖在页面上面，请用户验证。各个 App 弹出来的样子一样，App 只能定上面的字和允许哪些验证方式。

App 拿不到指纹、人脸本身，只能知道用户通过了没有。

## 推荐的做法

- **先用 `canAuthenticate()` 查能不能用，再决定显不显示入口。** 手机没有录入指纹时，不显示「用指纹登录」，直接用 App 自己的密码登录。
- **每次要用之前都查一次。** 用户随时可以录入、删除指纹，系统不通知 App。
- **关掉按钮写成用户接下来能做的事。** 比如「用密码登录」，用户点了，App 转去自己的密码登录。
- **付款这类敏感操作用 `'biometricStrong'`，可以加上 `'deviceCredential'`。** 允许锁屏密码时，没有录入指纹的用户也能验证。
- **按 `cause.code` 处理拒绝，不按 `message`。** `message` 是系统给的原话，跟着手机的语言变。

## 第一个例子

先在项目的 `nacre.config.json` 里声明 `android.permission.USE_BIOMETRIC`：

```json
{
  "permissions": ["android.permission.USE_BIOMETRIC"]
}
```

它是普通权限：声明了，装上 App 就有，不弹对话框问用户。改了 `permissions` 之后重新生成工程、重新装到手机上，见[配置 App](project-config.md#声明权限)。没声明时，调 `canAuthenticate()`、`authenticate()` 这些方法抛 `TypeError`，报错里说了要加到 `permissions` 里。

然后在 `main.js` 里，用户点「查看余额」时先查能不能用生物识别，能用就弹出验证对话框：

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
    const prompt = new BiometricPrompt({
      title: '验证身份',
      subtitle: '查看余额前先确认是你本人',
      negativeButtonText: '用密码登录',
    });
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
- 录入了时，点「查看余额」，弹出系统的验证对话框，上面有「用密码登录」按钮。
- 用户用录入过的指纹验证，对话框关掉，控制台输出 `验证通过 biometric`。
- 用户点「用密码登录」或者按返回键，对话框关掉，控制台输出 `没有通过 NotAllowedError`。

下面各节沿用这里的 `activity`。单独试某一节时，先写下面几行，再接着写那一节的代码：

```js
const activity = application.activities[0];
if (activity === undefined) throw new Error('还没有页面');
const manager = application.biometricManager;
```

## 先查能不能用

`canAuthenticate()` 收一个验证方式的数组，返回 `'success'` 或者不能用的原因：

```js
function biometricEntry() {
  const status = manager.canAuthenticate(['biometricWeak']);
  switch (status) {
    case 'success':
      return '用指纹或人脸登录';
    case 'errorNoneEnrolled':
      return '在系统设置里录入指纹后，可以用指纹登录';
    default:
      return null;
  }
}

console.log(biometricEntry());
```

**效果**：手机录入了指纹时，输出 `用指纹或人脸登录`；没有录入时，输出 `在系统设置里录入指纹后，可以用指纹登录`；没有传感器这类别的原因，输出 `null`，App 不显示这个入口。

- 结果只是调用这一刻的，每次调用都向系统问一次。
- 用户可能离开 App 去系统设置里录入指纹，回来时再查一次：

```js
activity.addEventListener('resume', () => {
  console.log('现在能用生物识别', manager.canAuthenticate(['biometricWeak']) === 'success');
});
```

**效果**：用户去系统设置里录入了指纹、再回到 App 时，输出 `现在能用生物识别 true`。

## 允许用锁屏密码代替

`allowedAuthenticators` 里写上 `'deviceCredential'`，用户也可以输锁屏密码验证。这时不能给 `negativeButtonText`：对话框上没有关掉按钮，有改用锁屏密码的入口。

```js
async function confirmPayment() {
  const methods = /** @type {const} */ (['biometricStrong', 'deviceCredential']);
  if (manager.canAuthenticate(methods) !== 'success') return false;
  const prompt = new BiometricPrompt({
    title: '确认付款',
    description: '向 example.com 付款 128.00 元',
    allowedAuthenticators: methods,
  });
  try {
    const { authenticationType } = await prompt.authenticate(activity);
    console.log('已确认', authenticationType);
    return true;
  } catch (err) {
    if (err instanceof DOMException) return false;
    throw err;
  }
}

confirmPayment().then((ok) => console.log('付款', ok ? '继续' : '取消'));
```

**效果**

- 弹出的对话框上有改用锁屏密码的入口。
- 用户用强生物识别通过，输出 `已确认 biometric`；输对锁屏密码，输出 `已确认 deviceCredential`。接着输出 `付款 继续`。
- 用户按返回键，输出 `付款 取消`。

只要手机设了锁屏密码，`canAuthenticate(['biometricStrong', 'deviceCredential'])` 就是 `'success'`，没有录入指纹的用户也能验证。

## 用户取消了、验证不了时

`authenticate()` 的 `Promise` 被拒绝时，错误是 `DOMException`。`name` 说明大类，`cause.code` 说明具体原因：

```js
/**
 * 弹出对话框，返回结果：'ok'、'password'、'cancel'、'locked' 或 'unavailable'
 * @param {BiometricPrompt} prompt
 */
async function verify(prompt) {
  try {
    await prompt.authenticate(activity);
    return 'ok';
  } catch (err) {
    if (!(err instanceof DOMException)) throw err;
    const cause = /** @type {BiometricPromptError | undefined} */ (err.cause);
    if (cause === undefined) return 'cancel';
    switch (cause.code) {
      case 'negativeButton':
        return 'password';
      case 'lockout':
      case 'lockoutPermanent':
        return 'locked';
      default:
        return err.name === 'NotSupportedError' ? 'unavailable' : 'cancel';
    }
  }
}

verify(new BiometricPrompt({ title: '登录', negativeButtonText: '用密码登录' })).then((result) => {
  console.log(result);
});
```

**效果**：用户点「用密码登录」，输出 `password`；按返回键，输出 `cancel`。

各种原因怎么处理：

| `name` | `cause.code` | 怎么处理 |
| --- | --- | --- |
| `NotAllowedError` | `'negativeButton'` | 用户点了关掉按钮：转去 App 自己的密码登录 |
| `NotAllowedError` | `'userCanceled'` | 用户按返回键关掉了：留在原来的界面，什么都不做 |
| `NotAllowedError` | `'lockout'`、`'lockoutPermanent'` | 失败太多次，生物识别被锁住了：改用 App 自己的密码登录 |
| `AbortError` | `'canceled'` | 系统取消了，比如 App 离开了前台：用户回来后再点一次就行 |
| `NotSupportedError` | `'noBiometrics'` 等 | 现在不能验证：改用 App 自己的密码登录 |
| `TimeoutError`、`UnknownError` | `'timeout'` 等 | 让用户再试一次 |

全部原因见 [`authenticate()`](../api/biometric-prompt/authenticate.md#返回值)。

## 用代码关掉对话框

给 `authenticate()` 一个 `signal`，取消它就关掉对话框，`Promise` 拒绝成 `signal.reason`：

```js
const controller = new AbortController();
const prompt = new BiometricPrompt({ title: '解锁', negativeButtonText: '取消' });
prompt.authenticate(activity, { signal: controller.signal }).catch((err) => {
  console.log(err === controller.signal.reason);
});
setTimeout(() => controller.abort(), 10000);
```

**效果**：对话框弹出 10 秒后关掉，控制台输出 `true`。

- `signal` 拒绝出来的错误没有 `cause`，和用户、系统关掉对话框分得开。
- App 离开前台时系统自己会取消，不用为这个写代码：`Promise` 拒绝成 `AbortError`，`cause.code` 是 `'canceled'`。

## 告诉用户怎么按

对话框弹着时，`BiometricPrompt` 上派发两个事件：用户试了一次没被认出来时派发 `authenticationfailed`；传感器读的时候系统给出提示时派发 `authenticationhelp`，事件对象是 `BiometricHelpEvent`。

```js
const prompt = new BiometricPrompt({ title: '解锁', negativeButtonText: '取消' });
let failures = 0;
prompt.addEventListener('authenticationfailed', () => {
  failures += 1;
  if (failures === 3) console.log('认不出来的话，可以点「取消」改用密码');
});
prompt.addEventListener('authenticationhelp', (e) => {
  console.log(e.helpCode, e.helpString);
});
prompt.authenticate(activity).catch(() => {});
```

**效果**：用户连续三次按了没录入的手指，第三次后输出 `认不出来的话，可以点「取消」改用密码`；手指只按到传感器的一角时，输出 `acquiredPartial` 和系统给的那句话。

- 这两个事件都不会让 `Promise` 拒绝：对话框还在，用户可以再试。
- 事件在稍后派发，都在 `Promise` 有结果之前到；有了结果之后不再派发。

## 刚验证过就不再问

Android 15 起，`getLastAuthenticationTime()` 给出用户上一次用强生物识别或锁屏密码验证通过的时刻，和 `performance.now()` 同一个钟。用户刚验证过时，可以不再弹对话框：

```js
/** @param {number} ms 多少毫秒之内算刚验证过 */
function verifiedWithin(ms) {
  if (manager.getLastAuthenticationTime === undefined) return false;
  const last = manager.getLastAuthenticationTime(['biometricStrong', 'deviceCredential']);
  return last !== null && performance.now() - last < ms;
}

console.log(verifiedWithin(30000) ? '30 秒内验证过' : '要验证');
```

**效果**：用户 30 秒内用强生物识别或锁屏密码验证通过过，输出 `30 秒内验证过`，否则输出 `要验证`。Android 14 及以下总是输出 `要验证`。这个记录是系统的，用户解锁手机也算。

## 按钮上用系统的说法

Android 12 起，`getStrings()` 给出系统怎么称呼这几种验证方式，App 自己的按钮用它，说法和系统一样、跟着手机的语言：

```js
const login = new TextView();
login.text = '验证身份';
if (manager.getStrings !== undefined) {
  const label = manager.getStrings(['biometricWeak']).buttonLabel;
  if (label !== null) login.text = label;
}
```

**效果**：Android 12 起，`login` 上是系统给的按钮文字；Android 11 上，或者系统给不出时，是 `验证身份`。

## 参见

- [`BiometricManager`](../api/biometric-manager.md)：能不能验证
- [`BiometricPrompt`](../api/biometric-prompt.md)：验证对话框
- [`authenticate()`](../api/biometric-prompt/authenticate.md)：被拒绝时的全部原因
- [`BiometricHelpEvent`](../api/biometric-help-event.md)：传感器读的时候系统给的提示
- [配置 App](project-config.md#声明权限)：在 `nacre.config.json` 里声明权限
- [处理页面和它的生命周期](activities.md)：`resume` 等页面事件
