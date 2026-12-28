# 申请运行时权限

这一篇讲怎么让 App 拿到要用户同意的权限：在配置里声明，用到时先查有没有，没有就向用户申请，以及用户拒绝了之后怎么办。用到 [`Application`](../api/application.md) 的 `checkSelfPermission()`，以及 [`Activity`](../api/activity.md) 的 `requestPermissions()` 和 `shouldShowRequestPermissionRationale()`。

Android 的权限分两种：

- **普通权限**，比如联网（`android.permission.INTERNET`）。在 `nacre.config.json` 里声明了，装上 App 就有。
- **运行时权限**，比如相机、麦克风、定位、通知。声明之后，还要在 App 运行时向用户申请：系统弹出一个对话框，用户同意了 App 才有。

权限都用全名，比如 `android.permission.CAMERA`。

## 推荐的做法

- **在用户要用这个功能时申请，不在启动时申请。** 用户点了「拍照」再问相机权限，他知道 App 为什么要。
- **每次用之前读一次 `checkSelfPermission()`。** 用户随时可以去系统设置里改权限，App 收不到通知。
- **用户拒绝过一次时，先说明为什么要。** `shouldShowRequestPermissionRationale()` 是 `true` 时，先用 App 自己的界面说清楚，用户看完再申请。
- **没有权限时 App 也要能用。** 用不了的功能给出提示，别的功能照常。

## 第一次申请

先在项目的 `nacre.config.json` 里声明要用的权限：

```json
{
  "permissions": ["android.permission.CAMERA"]
}
```

改了 `permissions` 之后重新生成工程、重新装到手机上，见[配置 App](project-config.md#声明权限)。

然后在 `main.js` 里，用户点按钮时先查、没有再申请：

```js
const CAMERA = 'android.permission.CAMERA';

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);

  const button = new TextView(activity);
  button.text = '拍照';
  button.setTextSize(0, dp(24));
  button.setPadding(dp(24), dp(80), dp(24), 0);
  button.isClickable = true;
  button.addEventListener('click', async () => {
    if (application.checkSelfPermission(CAMERA) === 'granted') {
      console.log('已经有相机权限');
      return;
    }
    const result = await activity.requestPermissions([CAMERA]);
    console.log('相机权限', result[CAMERA]);
  });
  activity.setContentView(button);
});
```

**效果**：

- 用户点「拍照」，弹出系统的对话框，问是否允许 App 拍照。
- 用户允许时控制台输出 `相机权限 granted`；拒绝时输出 `相机权限 denied`。
- 同意之后再点「拍照」，不弹对话框，直接输出 `已经有相机权限`。

下面各节沿用这里的 `CAMERA` 和 `activity`。单独试某一节时，先写下面几行：

```js
const CAMERA = 'android.permission.CAMERA';
const activity = application.activities[0];
if (activity === undefined) throw new Error('还没有页面');
```

## 查一下现在有没有

```js
const state = application.checkSelfPermission(CAMERA);
console.log(state);
```

**效果**：有相机权限时输出 `'granted'`，没有时输出 `'denied'`。

- 结果是整个 App 的状态，所以该方法在 `application` 上（`Activity` 上没有 `checkSelfPermission`），没有页面时也能调用。
- 没在 `nacre.config.json` 里声明的权限、或传入非字符串后按 `String()` 转换但系统不存在的权限，读出来是 `'denied'`；不带参数或传空字符串抛 `TypeError`。

## 先说明为什么要这个权限

用户拒绝过一次之后，`shouldShowRequestPermissionRationale()` 是 `true`（未问过或已授予后均为 `false`）。这时先用 App 自己的界面说明为什么要这个权限，用户看完了再申请：

```js
async function askForCamera() {
  if (application.checkSelfPermission(CAMERA) === 'granted') return true;
  if (activity === undefined) return false;
  if (activity.shouldShowRequestPermissionRationale(CAMERA)) {
    // 这里换成 App 自己的说明界面，等用户看完再往下走
    console.log('拍照要用相机，用来扫描商品上的条码');
  }
  const result = await activity.requestPermissions([CAMERA]);
  return result[CAMERA] === 'granted';
}

console.log('能用相机', await askForCamera());
```

**效果**：第一次调用直接弹出对话框。用户拒绝过一次之后再调用，先输出说明，再弹出对话框，最后输出 `能用相机 true` 或 `能用相机 false`。

说明界面可以用视图在页面的最上层拼一个，见[用视图拼弹窗和菜单](overlays.md)。

## 一次申请几个权限

拍视频要相机和麦克风两个权限，可以一起申请（接受任意 `Iterable<string>`，如数组或 `Set`；重复的权限会自动去重）。两个都要在 `nacre.config.json` 里声明：

```js
const MICROPHONE = 'android.permission.RECORD_AUDIO';
const result = await activity.requestPermissions([CAMERA, MICROPHONE]);
for (const [name, state] of Object.entries(result)) {
  console.log(name, state);
}
```

**效果**：按申请的顺序返回对象键值对，比如 `android.permission.CAMERA granted` 和 `android.permission.RECORD_AUDIO denied`。

- 已经有了的权限不再弹窗，结果里照样有它，值是 `'granted'`。全都有了时不弹对话框，直接兑现。

## 用户拒绝了之后

用户点了不允许，`requestPermissions()` 兑现，值是 `'denied'`，不算出错。

- 拒绝一次之后再申请，对话框还会弹出来，在这之前 `shouldShowRequestPermissionRationale()` 是 `true`。
- 拒绝多次被系统设为不再询问后，申请直接得到 `'denied'`，`shouldShowRequestPermissionRationale()` 回到 `false`。这时可引导用户调用 [`application.openSettings()`](../api/application.md#实例方法) 打开本应用设置页手动开启。

## 用户在系统设置里改了权限

用户可以随时在系统设置里给 App 授予或撤销权限：

- **授予**：再调 `checkSelfPermission()` 就读到 `'granted'`。
- **撤销**：系统通常结束 App 进程，回到 App 时从 `main.js` 重新开始。

因此在页面回到前台时再读一次，按结果更新界面：

```js
activity.addEventListener('resume', () => {
  const canTakePhoto = application.checkSelfPermission(CAMERA) === 'granted';
  console.log('能拍照', canTakePhoto);
});
```

## 申请时会出的错

下面几种情况，`requestPermissions()` 在调用时当场抛出，什么都不会申请：

- 未传参数或参数不是可迭代对象（如直接传字符串 `'android.permission.CAMERA'`）：`TypeError`。
- 传入空数组：抛 `RangeError`。
- 包含未在 `nacre.config.json` 里声明的权限：抛 `TypeError`，报错信息指出具体缺失权限、提示添加到 `nacre.config.json` 的 `"permissions"`，并列出已声明权限。
- 同一个页面上一次申请还没答完：抛 `InvalidStateError`。
- 页面已经销毁：抛 `InvalidStateError`（`shouldShowRequestPermissionRationale()` 同样抛 `InvalidStateError`，`application.checkSelfPermission()` 照常可用）。

申请发出去之后、用户答之前页面销毁了，`Promise` 拒绝，错误是 `DOMException`（`name === 'AbortError'`）：

```js
try {
  await activity.requestPermissions([CAMERA]);
} catch (err) {
  if (err instanceof DOMException && err.name === 'AbortError') {
    console.log('页面没了，这次申请作废');
  } else {
    throw err;
  }
}
```

## 参见

- [`Application`](../api/application.md)：`checkSelfPermission()` 与 `openSettings()`
- [`Activity`](../api/activity.md)：`requestPermissions()` 与 `shouldShowRequestPermissionRationale()`
- [配置 App](project-config.md#声明权限)：在 `nacre.config.json` 里声明权限
- [处理页面和它的生命周期](activities.md)：`resume` 等页面事件
