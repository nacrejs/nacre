---
type: reference
native: android.content.Intent.createChooser
---

# `Activity`: `share()` method

The **`share()`** method opens the system share sheet (`Intent.createChooser`) over this activity to share text, a URL, or local files backed by `ShareFileProvider`, and returns a `Promise` that fulfills with `{ completed, target }`.

When sharing files, the runtime maps local sandbox paths to `content://` URIs through its built-in `ShareFileProvider` (authority `${applicationId}.nacre.fileprovider`) and attaches `FLAG_GRANT_READ_URI_PERMISSION` and `ClipData`. Only files inside the app's `files`, `cache`, external `files`, and external `cache` directories can be shared; paths in `noBackupFiles`, `assets`, or outside those sandbox roots are rejected.

## Syntax

```
share(options)
```

### Parameters

**`options`**

An object that must provide at least one of `text`, `url`, or a non-empty `files` array:

- **`options.text`** <small>optional</small>: plain text to share (`Intent.EXTRA_TEXT`). When `url` is also provided, they are joined with a newline (`text + '\n' + url`).
- **`options.url`** <small>optional</small>: a URL string to share, placed in `Intent.EXTRA_TEXT`.
- **`options.title`** <small>optional</small>: preview title shown in the Android 10+ Sharesheet (`Intent.EXTRA_TITLE`).
- **`options.subject`** <small>optional</small>: subject line used by email and similar target apps (`Intent.EXTRA_SUBJECT`).
- **`options.chooserTitle`** <small>optional</small>: title passed to `Intent.createChooser()`. When omitted, Android uses its default chooser title.
- **`options.files`** <small>optional</small>: local files to share. Each entry can be a string path or a `{ path, mimeType?, name? }` object:
  - `path`: absolute path to a local file inside `files`, `cache`, external files, or external cache.
  - `mimeType` <small>optional</small>: explicit MIME type. When omitted, inferred from `name` or the filename extension, falling back to `'application/octet-stream'`.
  - `name` <small>optional</small>: display name exposed through `FileProvider` (`OpenableColumns.DISPLAY_NAME`).

### Return value

`Promise<ShareResult>`, fulfilling with `{ completed, target }`:

- The user chose a target in the chooser: fulfills with `{ completed: true, target }`. Android notifies the runtime via `IntentSender` when a component is chosen, and `target` is `ComponentName.flattenToString()` (or `null` if unavailable). **Note: Android only reports that the user selected a target in the chooser; it does not report or guarantee whether the target app completed or cancelled the action after receiving the intent.**
- The user dismissed the chooser without picking a target (for example by pressing the back key): when the activity resumes cleanly without an `IntentSender` callback, fulfills with `{ completed: false, target: null }`.

If sharing fails before or while waiting, the returned `Promise` rejects (it does not throw synchronously):

| Error name | When |
| --- | --- |
| `TypeError` | `options` is missing or not an object, a field has an invalid type, or none of `text`, `url`, or non-empty `files` are provided |
| `InvalidStateError` | The activity is destroyed, is not in the `resumed` state, or already has a share sheet open |
| `NotFoundError` | A file in `files` does not exist |
| `InvalidAccessError` | A path in `files` is a directory, is unreadable, or lies outside the shareable sandbox roots (including `noBackupFiles` and traversal paths) |
| `AbortError` | The activity was destroyed before sharing settled |
| `NotSupportedError` / `NotAllowedError` | No app can handle the share chooser or the system blocked the launch |

## Description

- Uses `Intent.ACTION_SEND` for text/URL or a single file, and `Intent.ACTION_SEND_MULTIPLE` for two or more files. For multiple files, identical MIME types keep that type, matching top-level types become `<type>/*`, and mixed types become `*/*`.
- Only one share sheet can be waiting on the same activity at a time; calling `share()` again before the previous `Promise` settles rejects with `InvalidStateError`.
- Use [`canShare()`](canshare.md) beforehand to check whether files exist and lie within the shareable sandbox directories.

## Examples

### Share text and a URL

```js
const result = await activity.share({
  title: 'Nacre',
  text: 'Check out Nacre',
  url: 'https://nacrejs.org',
  chooserTitle: 'Share via',
});
console.log(result.completed, result.target);
```

**Effect**: opens the system share sheet with preview title `Nacre`. Selecting a target logs `true` and the component name; pressing back logs `false` and `null`.

### Share a local file from the app sandbox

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

**Effect**: the runtime creates a `content://` URI through `ShareFileProvider` with temporary read permission and opens the system share sheet.

## Corresponding Android API

| Java / Kotlin | JS |
| --- | --- |
| `Intent(Intent.ACTION_SEND)` / `Intent.ACTION_SEND_MULTIPLE` | `activity.share(options)` |
| `FileProvider.getUriForFile(context, authority, file, displayName)` | `{ path, name }` in `options.files` |
| `intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)` and `intent.setClipData(...)` | Handled automatically |
| `Intent.createChooser(intent, chooserTitle, pendingIntent.intentSender)` | `activity.share({ chooserTitle, ... })` |
| `Intent.EXTRA_CHOSEN_COMPONENT` | `ShareResult.target` |

## See also

- [`canShare()`](canshare.md): check shareability before opening the chooser
- [`FileSystem`](../file-system.md): app sandbox directories and file I/O
- [`Activity`](../activity.md)
