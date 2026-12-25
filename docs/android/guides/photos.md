# 让用户选照片，把图片存进相册

这一篇讲三件事：用系统的照片选择器让用户选照片，把 App 做出来的图片存进相册，让 App 下次打开时还能读用户选过的照片。用到 [`Activity`](../api/activity.md) 的 [`pickVisualMedia()`](../api/activity/pickvisualmedia.md)，[`ContentResolver`](../api/content-resolver.md)（[`application.contentResolver`](../api/application/contentresolver.md)）的读、写方法，和给出相册地址、列名的 [`MediaStore`](../api/media-store.md)。

手机上的照片、视频放在共享存储里：手机上所有 App 都能看到的那部分存储，和每个 App 自己的那块存储（[`application.fileSystem`](../api/file-system.md)）分开。共享存储里的文件由系统的媒体库登记，相册 App 显示的就是媒体库里的图片。App 读写这些文件不用文件路径，用 `content://` 开头的地址：地址指向系统保管的一份内容，交给 `application.contentResolver` 读写。

## 推荐的做法

- **选照片用 `pickVisualMedia()`，不申请读照片的权限。** 照片选择器是系统的界面，用户选了哪些，App 就只能读哪些，App 不用申请任何权限。
- **存图片分三步：`insert()`、`write()`、`update()`。** 先加一条 `IS_PENDING` 是 1 的记录，再写内容，最后把 `IS_PENDING` 改成 0。改成 0 之前别的 App 看不到这个文件，相册里不会出现一张写了一半的图。存 App 自己的文件不用申请权限。
- **存进手机自带存储上的集合**：`MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)`。目录写 `'Pictures/<App 的名字>'`，App 存的图片都在一个目录里。
- **写失败了，删掉那条记录。** 不要在相册里留下一个内容不全的文件。
- **App 下次打开时还要用用户选的照片，保留授权。** 选回来的地址只在这一次进程里能读；调 `takePersistableUriPermission()` 保留读的授权，再把地址存进 [`application.storage`](../api/shared-preferences.md)。

## 第一个例子

从空白 App 开始：页面上一行「选一张照片」，下面一块显示选中的照片。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';

  const button = new TextView();
  button.text = '选一张照片';
  button.textSize = 20;
  button.paddingStart = 16;
  button.paddingTop = 16;
  button.paddingBottom = 16;

  const photo = new ImageView();
  photo.layout = { width: 'matchParent', height: 300 };
  photo.scaleType = 'centerCrop';

  page.addView(button);
  page.addView(photo);
  activity.contentView = page;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    page.paddingTop = insets.systemBars.top;
  });

  button.addEventListener('click', async () => {
    // 1. 打开照片选择器，只列照片
    const uris = await activity.pickVisualMedia({ mediaType: 'imageOnly' });
    // 2. 用户没选就关掉了：数组是空的
    const uri = uris[0];
    if (uri === undefined) return;
    // 3. 按地址读出内容
    const blob = await application.contentResolver.read(uri);
    // 4. 照片通常很大，按宽高的 1/4 解码
    const bitmap = await AImageDecoder.decodeBitmap(blob, { targetSampleSize: 4 });
    photo.drawable = new BitmapDrawable(bitmap);
  });
});
```

**效果**

- 状态栏下面是「选一张照片」，下面是一块撑满宽度、300 dp 高的空白。
- 点「选一张照片」，系统的照片选择器盖在页面上面打开，只列出照片。
- 点一张照片，选择器关掉，照片铺满下面那块地方。
- 不选、按返回键关掉选择器，页面不变。

大照片按显示的大小解码，见[显示图片](images.md#按显示的大小解码)。

下面各节沿用 `activity` 和 `resolver`。单独试某一节时，先写这几行，再接着写那一节的代码：

```js
const activity = application.activities[0];
if (activity === undefined) throw new Error('还没有页面');
const resolver = application.contentResolver;
```

## 用户没选就关掉了

用户按返回键、或者别的方式关掉选择器，`pickVisualMedia()` 兑现成空数组 `[]`。这不算出错，`Promise` 不会被拒绝。

```js
async function pickOne() {
  const uris = await activity.pickVisualMedia();
  console.log(uris.length === 0 ? '没有选' : '选了 ' + uris[0]);
}
pickOne();
```

**效果**：选了一项时输出 `选了` 和它的地址；不选就关掉时输出 `没有选`。

一个页面上同时只能开一个选择器。上一个还没关时再调，当场抛 `InvalidStateError`；把按钮做成在等结果时不响应，或者等上一个 `Promise` 有了结果再调。

## 一次选几张

`maxItems` 大于 1 时是多选：

```js
async function pickSeveral() {
  const uris = await activity.pickVisualMedia({ maxItems: 9, isOrderedSelection: true });
  for (const uri of uris) {
    const blob = await resolver.read(uri);
    console.log(uri, blob.size);
  }
}
pickSeveral();
```

**效果**：用户最多能选 9 项，选中的按点的先后标上序号；点确认的按钮之后，每一项输出一行地址和字节数。

`maxItems` 不能超过选择器的上限。上限由系统定；超过时当场抛 `RangeError`，报错里写着上限。

## 只选视频，或者只选某一种格式

```js
async function pickVideo() {
  const videos = await activity.pickVisualMedia({ mediaType: 'videoOnly' });
  const gifs = await activity.pickVisualMedia({ mimeType: 'image/gif' });
  console.log(videos.length, gifs.length);
}
pickVideo();
```

**效果**：第一次打开的选择器只列视频，第二次只列 GIF 动图。用户各选一项之后输出 `1 1`。

给了 `mimeType` 时，选择器不看 `mediaType`。

## App 下次打开时还要用这张照片

选回来的地址只在这一次进程里能读。用户选了头像，App 下次打开时还要显示它，就保留读的授权，再把地址存起来：

```js
async function chooseAvatar() {
  const uris = await activity.pickVisualMedia({ mediaType: 'imageOnly' });
  const uri = uris[0];
  if (uri === undefined) return;
  resolver.takePersistableUriPermission(uri);
  application.storage.set('avatar', uri);
}
chooseAvatar();
```

App 下次打开时，先看授权还在不在，再读：

```js
async function loadAvatar() {
  const uri = application.storage.get('avatar');
  if (typeof uri !== 'string') return null;
  const kept = resolver.persistedUriPermissions.some((p) => p.uri === uri && p.isReadPermission);
  if (!kept) return null;
  return AImageDecoder.decodeBitmap(await resolver.read(uri), { targetSampleSize: 4 });
}
loadAvatar().then((bitmap) => console.log(bitmap === null ? '没有头像' : bitmap.width));
```

**效果**：用户选过头像时，App 重新打开后输出解码出来的宽度（像素）；没选过时输出 `没有头像`。

- 用户换头像时，先用 [`releasePersistableUriPermission()`](../api/content-resolver/releasepersistableuripermission.md) 放掉旧地址的授权，再保留新的。
- 用户在相册里删了这张照片之后，`read()` 被拒绝。读之前要有「读不到就当没有头像」这条路。

另一种做法是把选中的照片复制一份到 App 自己的文件里：

```js
async function copyAvatar() {
  const uris = await activity.pickVisualMedia({ mediaType: 'imageOnly' });
  const uri = uris[0];
  if (uri === undefined) return;
  const blob = await resolver.read(uri);
  await application.fileSystem.writeBytes(application.fileSystem.files + '/avatar', blob);
}
copyAvatar();
```

**效果**：选中的照片存成 App 自己的文件 `files/avatar`，以后用 `application.fileSystem` 读。

复制一份不受用户在相册里删改照片的影响，代价是多占一份存储空间。

## 把图片存进相册

App 自己画的、下载的图片，存进相册分三步：

```js
async function saveToGallery() {
  // 一张 256 × 256 像素的图，编码成 PNG
  const bitmap = Bitmap.createBitmap({ width: 256, height: 256 });
  bitmap.eraseColor('#2196f3');
  const png = await bitmap.compress({ format: 'png' });

  const columns = MediaStore.MediaColumns;
  // 1. 在手机自带存储的图片集合里加一条记录，先标成「正在写」
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'poster.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.RELATIVE_PATH]: 'Pictures/MyApp',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return null;
  // 2. 写内容
  await resolver.write(uri, png);
  // 3. 写完了，让别的 App 看得到
  await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  return uri;
}
saveToGallery().then((uri) => console.log('存好了', uri));
```

**效果**：控制台输出 `存好了` 和新图片的地址，地址以 `content://media/` 开头。一张 256 × 256 像素的蓝色方块存进共享存储的 `Pictures/MyApp` 目录。

- 不用申请权限，也不弹对话框。
- 记下 `insert()` 兑现的地址：以后改、删这张图片都用它。
- 下载来的图片，`fetch()` 拿到的 `Blob` 直接交给 `write()`，不用解码。

## 写到一半失败了

`write()` 被拒绝时（比如存储空间满了，`name` 是 `'QuotaExceededError'`），删掉 `insert()` 加的那条记录：

```js
async function saveSafely(/** @type {Blob} */ png) {
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'poster.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return null;
  try {
    await resolver.write(uri, png);
    await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  } catch (err) {
    await resolver.delete(uri);
    throw err;
  }
  return uri;
}
```

**效果**：写成功时兑现成新图片的地址；写失败时那条记录被删掉，`Promise` 以原来的错误被拒绝。

## 删掉自己存的图片

```js
async function removeSaved(/** @type {string} */ uri) {
  const deleted = await resolver.delete(uri);
  console.log('删了', deleted, '张');
}
```

**效果**：传入 `saveToGallery()` 兑现的地址，输出 `删了 1 张`，这张图片的文件也没有了。

- 删自己存的图片不用申请权限，也不弹对话框。
- 删掉之后再用这个地址：`read()` 以 `NotFoundError` 被拒绝，`update()` 以 `NotAllowedError` 被拒绝。

## 出错时得到什么

`insert()`、`update()`、`delete()`、`write()` 返回 `Promise`，出错时被拒绝，错误是 [`DOMException`](../api/dom-exception.md)，用 `name` 判断：

| `name` | 什么时候 |
| --- | --- |
| `'NotAllowedError'` | 不让这个 App 做：这条记录已经删了，或者改、删别的 App 存的文件 |
| `'NotFoundError'` | 地址上什么都没有 |
| `'QuotaExceededError'` | 手机的存储空间满了 |
| `'OperationError'` | 别的原因，比如列的值不对 |

参数写错（列名是空串、值是函数、`write()` 的内容不是字节）时，`Promise` 以 `TypeError` 被拒绝。`pickVisualMedia()` 的选项写错时当场抛出，见它的[参考页](../api/activity/pickvisualmedia.md#异常)。

## 参见

- [`pickVisualMedia()`](../api/activity/pickvisualmedia.md)：打开照片选择器
- [`ContentResolver`](../api/content-resolver.md)：按地址读写内容
- [`MediaStore`](../api/media-store.md)：相册的地址和列名
- [显示图片](images.md)：把读出来的照片解码、显示
- [读写文件](files.md)：App 自己的文件
