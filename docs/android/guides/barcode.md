# 扫一扫、条形码与二维码

这一篇讲怎么用 `@nacrejs/android-barcode` 在 Android 上做两件事：把相机实时预览画面放到页面上扫一维码/二维码，以及对已有图片（`Bitmap`）离线解码。

底层基于 AndroidX CameraX（`PreviewView` + `ImageAnalysis`）与内置模型的 Google ML Kit 条码识别（不依赖 Google Play Services，离线可用）。使用时会把 `BarcodePreviewView`、`BarcodeScanner` 和 `BarcodeDetectEvent` 加到全局对象上。

几个特点：

- **没有现成的扫码框或遮罩界面**：`BarcodePreviewView` 是一个普通 [`View`](../api/view.md)，放进 `FrameLayout` 或 `ConstraintLayout` 后，扫码框、动画、手电筒按钮和相册入口都由 JS 自己拼 `View` 叠在上面。
- **支持静态图片识别**：通过 `BarcodeScanner.scanBitmap()` 在后台线程识别已有 `Bitmap`（例如用[照片选择器](photos.md)选回的图片解码后），不打开相机。
- **不绑定业务或重连逻辑**：切前后台由宿主 `Activity` 的生命周期托管；视图离开页面（`detach`）或页面销毁时自动释放相机。

## 准备

### 1. 安装包

在项目里安装 `@nacrejs/android-barcode`：

```sh
npm install -D https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-barcode-0.2.0.tgz
```

然后在入口文件顶部加上类型声明引用：

```js
/// <reference types="@nacrejs/types/android" />
/// <reference types="@nacrejs/android-barcode" />
```

### 2. 相机权限

能力包自身的 Android 清单已经合并了 `android.permission.CAMERA`（不需要改 CLI 或额外手写 `<uses-permission>`），不过 Android 6 以上仍需在运行时向用户申请权限：

```js
if (application.checkSelfPermission('android.permission.CAMERA') !== 'granted') {
  const result = await activity.requestPermissions(['android.permission.CAMERA']);
  if (result['android.permission.CAMERA'] !== 'granted') return;
}
```

权限申请细节见[申请运行时权限](permissions.md)。缺权限时调用 `preview.start()` 会以 `NotAllowedError` 拒绝，并派发 `error` 事件。

## 推荐的做法

- **只传需要的格式能提高识别速度和减少误扫。** 默认 `formats` 为 `null` 会扫描全部 13 种格式；如果只需要扫二维码，把 `formats` 设为 `['qrCode']`。
- **扫到码后用 `scanning = false` 暂停解码，别急着调 `stop()`。** 等待接口返回或弹窗确认期间把 `preview.scanning = false` 可以立即停掉解码同时保持预览画面，不黑屏闪烁；确认不需要相机再调 `await preview.stop()`。
- **使用 `detect` 返回的 `boundingBox` 叠框时直接用 dp。** 实时预览返回的 `boundingBox` 和 `cornerPoints` 已经经过 CameraX 坐标变换换算到 `BarcodePreviewView` 的 dp 坐标系；`BarcodeScanner.scanBitmap()` 返回的坐标则按原 `Bitmap` 的 px 给出。

## 实时相机预览扫码

下面例子在一个全屏 `FrameLayout` 里放入 `BarcodePreviewView`，右上角叠一个开关手电筒按钮，扫到码先设 `scanning = false` 避免重复触发：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  root.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT);

  const preview = new BarcodePreviewView();
  preview.scaleType = 'fillCenter';
  preview.formats = ['qrCode', 'ean13'];
  root.addView(preview, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

  const torchButton = new TextView(activity);
  torchButton.text = '手电筒';
  const torchLp = new FrameLayoutParams(
    LayoutParams.WRAP_CONTENT,
    LayoutParams.WRAP_CONTENT,
    Gravity.TOP | Gravity.END,
  );
  torchLp.setMargins(0, 48, 24, 0);
  torchButton.addEventListener('click', () => {
    if (preview.hasTorch) preview.torch = !preview.torch;
  });
  root.addView(torchButton, torchLp);

  preview.addEventListener('detect', (evt) => {
    const code = evt.barcodes[0];
    preview.scanning = false;
    console.log(code.format, code.rawValue, code.boundingBox);
  });

  preview.addEventListener('error', (evt) => {
    console.warn('camera error:', evt.message);
  });

  activity.setContentView(root);

  (async () => {
    const perm = await activity.requestPermissions(['android.permission.CAMERA']);
    if (perm['android.permission.CAMERA'] !== 'granted') return;
    await preview.start();
  })();
});
```

常用成员一览：

- **状态属性**（free 时也可预设）：`scaleType`（默认 `'fillCenter'`）、`lensFacing`（`'back' | 'front'`，默认 `'back'`）、`formats`（`BarcodeFormat[] | null`，传空数组抛 `TypeError`）、`scanning`（`boolean`，默认 `true`）、`torch`（`boolean`，默认 `false`）、`zoomRatio`（正数，默认 `1`）。
- **只读硬件状态**：`running`、`hasTorch`、`minZoomRatio`、`maxZoomRatio`。未运行或已停止时 `hasTorch` 为 `false`，缩放范围回落为 `1`。
- **控制方法**：`start()`（异步绑定 CameraX，已在运行时幂等 resolve）、`stop()`（异步解绑并释放硬件，未运行时幂等 resolve）、`focusAt(x, y)`（按 View dp 坐标定点对焦测光）。
- **事件**：`'start'`、`'stop'`、`'detect'`（`BarcodeDetectEvent`）、`'error'`（`ErrorEvent`）。

## 扫描静态图片（`Bitmap`）

不想开相机、或者用户从相册挑了一张带码的图，直接调用 `BarcodeScanner.scanBitmap()` 在后台线程解码：

```js
const uris = await activity.pickVisualMedia({ mediaType: 'imageOnly' });
if (uris.length > 0) {
  const blob = await application.contentResolver.read(uris[0]);
  const bitmap = await AImageDecoder.decodeBitmap(blob, { allocator: 'software' });
  const codes = await BarcodeScanner.scanBitmap(bitmap, { formats: ['qrCode'] });
  for (const code of codes) {
    console.log(code.format, code.rawValue, code.rawBytes);
  }
}
```

传入 `HARDWARE` 配置的只读 `Bitmap` 或已 `recycle()` 的 `Bitmap` 会以 `InvalidStateError` 拒绝；解码图片时请指定 `{ allocator: 'software' }`。支持传 `rotationDegrees`（`0` / `90` / `180` / `270`）以矫正图片朝向。

## 明确不支持的事项

- **不内置扫描动画线、遮罩与相册按钮**：请直接在父容器里用普通 `View` 组合绘制。
- **不做录像、拍照与逐帧像素回传 JS**：像素帧只在原生传给 ML Kit，避免跨线程/跨引擎拷贝卡顿。
- **不同时开启多个预览视图**：同一进程里不要并发让多个 `BarcodePreviewView` 同时调用 `start()`。
