---
type: reference
native: androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
---

# `Activity`：`pickVisualMedia()` 方法

**`pickVisualMedia()`** 方法在页面上打开系统的照片选择器，让用户选照片或视频，返回一个 `Promise`，兑现成用户选中的那些的 `content://` 地址。

照片选择器是系统提供的选图界面，列出手机上的照片和视频。App 不用申请任何权限：用户选了哪些，App 就能读哪些，别的读不到。选回来的是地址，不是内容本身。`content://` 地址指向系统保管的一份内容，用 [`application.contentResolver.read()`](../content-resolver/read.md) 读出来。

## 语法

```
pickVisualMedia()
pickVisualMedia(options)
```

### 参数

**`options`** <small>可选</small>

一个对象。不传、传 `null` 或 `undefined` 时，下面的成员都取默认值；某个成员是 `undefined` 时，这个成员取默认值。

**`options.mediaType`** <small>可选</small>

选择器里列出什么，字符串：

| 取值 | 效果 |
| --- | --- |
| `'imageAndVideo'` | 照片和视频都列出。默认值 |
| `'imageOnly'` | 只列照片 |
| `'videoOnly'` | 只列视频 |

给了 `mimeType` 时，选择器不看 `mediaType`，但写错了照样抛 `TypeError`。

**`options.mimeType`** <small>可选</small>

只列这一种 MIME 类型的文件，字符串，比如 `'image/gif'`。默认 `null`：按 `mediaType` 列。不是 `null`、`undefined` 时按字符串转换（`String()`）。

**`options.maxItems`** <small>可选</small>

用户最多能选几项，整数。按 `Number()` 转换后向零取整。默认 1。

- 1：单选。用户点一项，选择器就关掉，`Promise` 兑现。
- 大于 1：多选。用户点好几项，再点选择器上确认的按钮。
- 不能小于 1，也不能超过选择器的上限。上限由系统定，超过时 `RangeError` 的报错里写着上限是多少。手机上没有系统的照片选择器时没有上限。

**`options.isOrderedSelection`** <small>可选</small>

多选时，是否按用户点的先后给选中的项标上序号，布尔值，按 `Boolean()` 转换。默认 `false`。

- `true`：选中的项上显示 1、2、3……，兑现的数组按这个顺序排。
- `false`：选中的项上只有选中的标记。

**`options.defaultTab`** <small>可选</small>

选择器打开时显示哪一页，字符串：

| 取值 | 效果 |
| --- | --- |
| `'photos'` | 全部照片和视频。默认值 |
| `'albums'` | 相册的列表 |

**`options.accentColor`** <small>可选</small>

选择器的强调色，用在按钮、选中标记上。一个[颜色字符串](../colors.md)，比如 `'#1a73e8'`。默认 `null`：用系统的颜色。

### 返回值

`Promise<string[]>`。用户关掉选择器之后兑现：

- 用户选了：选中的每一项的地址，都以 `content://` 开头。单选时数组里有一个地址。
- 用户没选就关掉选择器（比如按返回键）：空数组 `[]`。这不算出错。

下面两种情况拒绝，错误是 [`DOMException`](../dom-exception.md)：

| `name` | 什么时候 | `message` |
| --- | --- | --- |
| `'AbortError'` | 用户选完之前页面就销毁了 | `The activity was destroyed before the user picked` |
| `'NotSupportedError'` | 手机上没有能选照片的 App | `No app on this device can pick photos: …` |

### 异常

下面这些在调用时当场抛出，选择器不会打开。

**`TypeError`**

- `options` 不是对象：`Failed to execute 'pickVisualMedia' on 'Activity': options must be an object, got 5`（`got` 后面是传进来的值）
- `mediaType` 不是上面三个取值之一：`Failed to execute 'pickVisualMedia' on 'Activity': mediaType has no value "pictures"; expected one of: imageAndVideo / imageOnly / videoOnly`
- `mimeType` 是空串：`Failed to execute 'pickVisualMedia' on 'Activity': mimeType is empty`
- `maxItems` 转换出来不是有限数：`Failed to execute 'pickVisualMedia' on 'Activity': maxItems: expected a finite number, got "many"`
- `defaultTab` 不是上面两个取值之一：`Failed to execute 'pickVisualMedia' on 'Activity': defaultTab has no value "recent"; expected one of: photos / albums`
- `accentColor` 不是颜色：`Failed to execute 'pickVisualMedia' on 'Activity': accentColor: "#GGG" is not a valid color`

**`RangeError`**

- `maxItems` 小于 1：`Failed to execute 'pickVisualMedia' on 'Activity': maxItems must be at least 1, got 0`
- `maxItems` 超过选择器的上限：`Failed to execute 'pickVisualMedia' on 'Activity': maxItems must be at most <上限> (the picker's limit), got <maxItems>`

**`DOMException`**

- 页面已经销毁，`InvalidStateError`：`Failed to execute 'pickVisualMedia' on 'Activity': the activity has been destroyed`
- 这个页面上打开的选择器还没关，`InvalidStateError`：`Failed to execute 'pickVisualMedia' on 'Activity': a picker opened on this activity is still waiting for the user`。一个页面上同时只开一个选择器，等上一个的 `Promise` 兑现或拒绝之后再调。

## 说明

- 选回来的地址用 [`read()`](../content-resolver/read.md) 读，得到一个 [`Blob`](../blob.md)。是图片的话，用 [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) 把它解码后显示。
- App 能读这些地址，到 App 的进程结束为止。App 下次打开后还要读，先调 [`takePersistableUriPermission()`](../content-resolver/takepersistableuripermission.md)，或者把内容存进 App 自己的文件。
- 手机上没有系统的照片选择器时（Android 11、12 上没装带照片选择器的系统更新），打开的是别的选图界面，比如系统的文件选择器。
- 选择器开着时 App 的进程被系统结束了，这次的结果就丢了，用户回到 App 时从 `main.js` 重新开始。

## 示例

### 让用户选一张照片

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView();
  button.text = '选一张照片';
  button.textSize = 24;
  button.paddingTop = 80;
  button.paddingStart = 24;
  button.addEventListener('click', async () => {
    const uris = await activity.pickVisualMedia({ mediaType: 'imageOnly' });
    if (uris.length === 0) {
      console.log('没有选');
      return;
    }
    const blob = await application.contentResolver.read(uris[0]);
    console.log('选了一张', blob.type, blob.size);
  });
  activity.contentView = button;
});
```

**效果**

- 点「选一张照片」，系统的照片选择器盖在页面上面打开。
- 点其中一张照片，选择器关掉，控制台输出 `选了一张`、这张照片的 MIME 类型和字节数。
- 不选、按返回键关掉选择器，输出 `没有选`。

### 一次选几张

```js
const activity = application.activities[0];
if (activity !== undefined) {
  activity.pickVisualMedia({ maxItems: 5, isOrderedSelection: true }).then((uris) => {
    console.log('选了 ' + uris.length + ' 项');
  });
}
```

**效果**：选择器打开，用户最多能选 5 项，选中的按点的先后标上序号。用户点确认的按钮之后，控制台输出选了几项。

## 对应的 Android API

AndroidX 的 `ActivityResultContracts.PickVisualMedia`（单选）和 `PickMultipleVisualMedia`（多选）：先用 `registerForActivityResult()` 登记，结果在回调里，再用 `launcher.launch(request)` 打开。JS 里一个方法、一个 `Promise`，不用登记。

| Java | JS |
| --- | --- |
| `registerForActivityResult(new PickVisualMedia(), callback)`，`launcher.launch(request)` | `await activity.pickVisualMedia()` |
| `new PickMultipleVisualMedia(maxItems)` | `pickVisualMedia({ maxItems })`，`maxItems` 大于 1 |
| `PickVisualMediaRequest.Builder().setMediaType(PickVisualMedia.ImageOnly.INSTANCE)` | `{ mediaType: 'imageOnly' }` |
| `setMediaType(new PickVisualMedia.SingleMimeType("image/gif"))` | `{ mimeType: 'image/gif' }` |
| `setOrderedSelection(true)` | `{ isOrderedSelection: true }` |
| `setDefaultTab(PickVisualMedia.DefaultTab.AlbumsTab.INSTANCE)` | `{ defaultTab: 'albums' }` |
| `setAccentColor(0xFF1A73E8L)` | `{ accentColor: '#1a73e8' }` |

Java 的单选回调收到一个 `Uri`，用户没选时是 `null`；JS 里总是兑现成数组，没选时是 `[]`。Java 的地址是 `Uri` 对象，这里是字符串。

## 参见

- [让用户选照片，把图片存进相册](../../guides/photos.md)
- [`read()`](../content-resolver/read.md)：读出选回来的内容
- [`takePersistableUriPermission()`](../content-resolver/takepersistableuripermission.md)：App 下次打开时还能读选回来的地址
- [`AImageDecoder`](../a-image-decoder.md)：把读出来的图片解码
- [`Activity`](../activity.md)
