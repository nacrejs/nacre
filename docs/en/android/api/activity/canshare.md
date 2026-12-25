---
type: reference
native: android.content.Intent.ACTION_SEND
---

# `Activity`: `canShare()` method

The **`canShare()`** method checks whether the given share options can be shared on this activity with [`share()`](share.md), without opening the system share sheet.

It checks that `options` is valid, that at least one shareable piece of content (`text`, `url`, or a non-empty `files` array) is provided, and that every local file exists, is a regular file, and lies inside one of the app sandbox roots exposed through `ShareFileProvider` (`files`, `cache`, external files, external cache).

## Syntax

```
canShare(options)
```

### Parameters

**`options`**

An object with the same shape as [`share()`](share.md#parameters): optional `text`, `url`, `title`, `subject`, `chooserTitle`, and `files`.

### Return value

A boolean:

- `true`: `options` has at least one piece of shareable content (non-empty `text`, non-empty `url`, or non-empty `files`), the activity has not been destroyed, and every file in `files` exists inside the shareable sandbox roots, is not a directory, and is readable.
- `false`: none of `text`, `url`, or non-empty `files` are provided, the activity is already destroyed, or any file path does not exist, is a directory, or lies outside the shareable sandbox roots.

### Exceptions

**`TypeError`**

- `options` is missing or not an object (such as `null`, `undefined`, a number, or an array): `Failed to execute 'canShare' on 'Activity': options must be an object, got …`
- `files` is not an array or iterable, an entry in `files` is not a string or an object with a non-empty `path`, or `mimeType` / `name` is explicitly empty.

## Examples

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

**Effect**: if the file exists inside a shareable sandbox root, `canShare()` returns `true` and the share sheet opens; if the file was deleted or points outside shareable roots, `canShare()` returns `false` without opening the chooser.

## Corresponding Android API

Android has no single built-in check for this; `canShare()` validates `ShareOptions`, activity state, and `ShareFileProvider` sandbox rules in the runtime.

## See also

- [`share()`](share.md): open the system share sheet
- [`FileSystem`](../file-system.md): app sandbox directories and file I/O
- [`Activity`](../activity.md)
