---
type: reference
native: android.content.Intent.createChooser
---

# `Activity`：`share()` 方法

**`share()`** 方法在这个页面上打开系统的分享面板（`Intent.createChooser`），把文字、链接或由 `ShareFileProvider` 提供的本地文件分享给用户选择的目标应用，返回一个兑现为 `{ completed, target }` 的 `Promise`。

分享文件时，运行时通过内置的 `ShareFileProvider`（authority 为 `${applicationId}.nacre.fileprovider`）把应用沙盒内的文件路径映射为 `content://` 地址，并自动附上 `FLAG_GRANT_READ_URI_PERMISSION` 和 `ClipData`。只能分享应用内部 `files`、`cache` 以及应用外部 `files`、`cache` 目录下的文件；`noBackupFiles`、`assets` 和沙盒外的路径都会被拒绝。

## 语法

```
share(options)
```

### 参数

**`options`**

一个对象，必须至少提供 `text`、`url` 或非空 `files` 中的一项：

- **`options.text`** <small>可选</small>：要分享的文本（`Intent.EXTRA_TEXT`）。如果同时传了 `url`，会用换行拼成 `text + '\n' + url`。
- **`options.url`** <small>可选</small>：要分享的链接字符串，放进 `Intent.EXTRA_TEXT`。
- **`options.title`** <small>可选</small>：Android 10 及以上系统分享面板预览区显示的标题（`Intent.EXTRA_TITLE`）。
- **`options.subject`** <small>可选</small>：邮件等目标应用使用的主题（`Intent.EXTRA_SUBJECT`）。
- **`options.chooserTitle`** <small>可选</small>：传给 `Intent.createChooser()` 的选择器标题。不传时使用系统默认标题。
- **`options.files`** <small>可选</small>：要分享的本地文件列表，每一项可以是字符串路径，也可以是 `{ path, mimeType?, name? }` 对象：
  - `path`：本地文件的绝对路径（须位于 `files`、`cache`、应用外部文件或外部缓存目录内）。
  - `mimeType` <small>可选</small>：文件的 MIME 类型。不传时根据 `name` 或文件名扩展名推断，无法识别时使用 `'application/octet-stream'`。
  - `name` <small>可选</small>：通过 `FileProvider` 暴露给接收方的显示文件名（`OpenableColumns.DISPLAY_NAME`）。

### 返回值

`Promise<ShareResult>`，字段为 `{ completed, target }`：

- 用户在系统分享面板中选了一个目标应用：兑现为 `{ completed: true, target }`。Android 通过 `IntentSender` 回调通知用户点选了某个组件，`target` 为选中组件的 `ComponentName.flattenToString()` 字符串（系统未提供时为 `null`）。**注意：Android 平台只通知「用户在分享面板里选了目标」，并不保证、也不汇报目标应用后续是否真正完成了发送或被用户中途取消。**
- 用户没选目标就关掉分享面板（比如按返回键）：当页面重新恢复前台且没有收到 `IntentSender` 回调时，兑现为 `{ completed: false, target: null }`。

在面板打开之前或等待期间出错，返回的 `Promise` 会拒绝（不会当场同步抛异常）：

| 错误名 | 什么时候 |
| --- | --- |
| `TypeError` | `options` 缺失或不是对象、选项类型错误，或者 `text`、`url`、非空 `files` 全都没有提供 |
| `InvalidStateError` | 页面已经销毁、当前未处于 `resumed` 状态，或者这个页面上已经有一个分享面板开着 |
| `NotFoundError` | `files` 中的某个文件不存在 |
| `InvalidAccessError` | `files` 中的某个路径是目录、不可读，或者位于可分享沙盒目录之外（包括 `noBackupFiles` 和跨目录路径） |
| `AbortError` | 用户结束选择之前页面被销毁 |
| `NotSupportedError` / `NotAllowedError` | 系统上没有应用能打开分享面板，或被系统安全策略拦截 |

## 说明

- 只有 1 个文件或只有文本/链接时使用 `Intent.ACTION_SEND`；有 2 个及以上文件时使用 `Intent.ACTION_SEND_MULTIPLE`。多个文件时，所有文件类型相同则保留该类型，主类型相同则用 `<type>/*`，否则用 `*/*`。
- Android 上只有一个分享面板能同时在同一个页面上等待结果；上一个 `share()` 还没结算前再调会以 `InvalidStateError` 拒绝。
- 可以先用 [`canShare()`](canshare.md) 检查文件是否存在且在可分享沙盒路径内。

## 示例

### 分享文字和链接

```js
const result = await activity.share({
  title: 'Nacre',
  text: 'Check out Nacre',
  url: 'https://nacrejs.org',
  chooserTitle: 'Share via',
});
console.log(result.completed, result.target);
```

**效果**：打开系统分享面板，预览标题为 `Nacre`。用户选一个目标后输出 `true` 和目标组件名；按返回键关掉输出 `false` 和 `null`。

### 分享应用沙盒里的本地文件

```js
const fs = application.fileSystem;
const path = fs.cache + '/summary.txt';
await fs.writeText(path, 'Hello from Nacre');

if (activity.canShare({ files: [path] })) {
  await activity.share({
    chooserTitle: 'Export summary',
    files: [{ path, mimeType: 'text/plain', name: 'summary.txt' }],
  });
}
```

**效果**：运行时通过 `ShareFileProvider` 生成 `content://` 地址并附上临时读权限，打开系统分享面板让用户选择接收该文件的应用。

## 对应的 Android API

| Java / Kotlin | JS |
| --- | --- |
| `Intent(Intent.ACTION_SEND)` / `Intent.ACTION_SEND_MULTIPLE` | `activity.share(options)` |
| `FileProvider.getUriForFile(context, authority, file, displayName)` | `options.files` 里的 `{ path, name }` |
| `intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)` 与 `intent.setClipData(...)` | 自动处理 |
| `Intent.createChooser(intent, chooserTitle, pendingIntent.intentSender)` | `activity.share({ chooserTitle, ... })` |
| `Intent.EXTRA_CHOSEN_COMPONENT` | `ShareResult.target` |

## 参见

- [`canShare()`](canshare.md)：不弹面板先检查能不能分享
- [`FileSystem`](../file-system.md)：应用沙盒目录与文件读写
- [`Activity`](../activity.md)
