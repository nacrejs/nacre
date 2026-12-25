---
type: reference
native: android.content.Intent.ACTION_SEND
---

# `Activity`：`canShare()` 方法

**`canShare()`** 方法在不弹出系统分享面板的情况下，检查这份分享内容在这个页面上能不能调用 [`share()`](share.md) 分享。

它会检查 `options` 是否有效、有没有实际可分享的内容（`text`、`url` 或非空 `files`），以及每一个本地文件是不是存在、是不是普通文件、是不是位于运行时通过 `ShareFileProvider` 允许分享的应用沙盒目录（`files`、`cache`、应用外部文件目录、应用外部缓存目录）内。

## 语法

```
canShare(options)
```

### 参数

**`options`**

一个对象，结构与 [`share()`](share.md#参数) 相同：可包含 `text`、`url`、`title`、`subject`、`chooserTitle` 和 `files`。

### 返回值

布尔值：

- `true`：`options` 至少包含一项有效内容（非空 `text`、非空 `url` 或非空 `files`），页面尚未销毁，且所有 `files` 都存在于可分享沙盒目录内、不是目录且可读。
- `false`：没有可分享的内容、页面已经销毁，或任一文件路径不存在、是目录或不在可分享的沙盒目录内。

### 异常

**`TypeError`**

- 没传 `options`，或者传的不是对象（如 `null`、`undefined`、数字、数组）：`Failed to execute 'canShare' on 'Activity': options must be an object, got …`
- `files` 不是数组或可迭代对象，或者其中的某一项不是字符串或带非空 `path` 的对象，或者显式传了空的 `mimeType` / `name`。

## 示例

```js
const fs = application.fileSystem;
const file = fs.files + '/report.txt';
await fs.writeText(file, 'Report');

const options = {
  title: 'Report',
  files: [{ path: file, mimeType: 'text/plain', name: 'report.txt' }],
};

if (activity.canShare(options)) {
  await activity.share(options);
}
```

**效果**：如果文件存在且位于可分享沙盒目录内，`canShare()` 返回 `true`，随后打开系统分享面板；如果文件已被删除或位于不可分享路径，`canShare()` 返回 `false`，不弹出面板。

## 对应的 Android API

Android 没有对应的单次检查方法；`canShare()` 在运行时本地校验 `ShareOptions`、页面状态以及 `ShareFileProvider` 沙盒路径规则。

## 参见

- [`share()`](share.md)：打开系统分享面板
- [`FileSystem`](../file-system.md)：应用沙盒目录与文件读写
- [`Activity`](../activity.md)
