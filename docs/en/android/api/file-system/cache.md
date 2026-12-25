---
type: reference
native: "android.content.Context#getCacheDir"
---

# `FileSystem`: `cache` property

The read-only **`cache`** property is the absolute path of the directory for content that can be obtained again (downloaded images, cached API responses).

## Value

A string. It starts with `/`, has no trailing `/`, and ends with `/cache`.

- Readable: yes.
- Writable: no. Assigning to it throws a `TypeError`.
- It does not change while the app is running, so there is no change notification.
- It is under the same app directory as [`files`](files.md) and [`noBackupFiles`](nobackupfiles.md).
- **When the phone is low on storage, the system deletes files in it.** The user can also clear the app's cache in the system settings.
- It does not go into Android's automatic backup.

The system may already have deleted the files here. Before reading, use [`exists()`](exists.md) to check whether they are still there, and download them again if not. Before writing into it, use [`makeDirectory()`](makedirectory.md) to create a subdirectory of your own.

## Examples

```js
const fs = application.fileSystem;
const imagePath = fs.cache + '/images/avatar.png';
console.log(imagePath.startsWith(fs.cache));
```

**Result**: the console prints `true`.

## Corresponding Android API

`Context.getCacheDir()`. Here it is a path string, not a `File`.

## See also

- [Save downloaded images into the cache directory](../../guides/files.md#save-downloaded-images-into-the-cache-directory)
- [Choose a directory](../../guides/files.md#choose-a-directory)
