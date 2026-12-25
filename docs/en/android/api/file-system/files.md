---
type: reference
native: "android.content.Context#getFilesDir"
---

# `FileSystem`: `files` property

The read-only **`files`** property is the absolute path of the directory for the app's own files. Put the user's data and the files the app needs to run here.

## Value

A string. It starts with `/`, has no trailing `/`, and ends with `/files`.

- Readable: yes.
- Writable: no. Assigning to it throws a `TypeError`.
- It does not change while the app is running, so there is no change notification.
- On a Pixel 6 (Android 17) it is `/data/user/0/<package name>/files`. It is under the same app directory as [`noBackupFiles`](nobackupfiles.md) and [`cache`](cache.md).
- This directory already exists, so you can write files into it directly.
- The system does not delete the files in it, and they are still there after the app's process ends and the app is opened again.
- It goes into Android's automatic backup by default.
- Only this app can read and write it; other apps cannot read it.

Files you do not want in backups (for example an identifier specific to this phone, or a token you can get again by signing in) belong in [`noBackupFiles`](nobackupfiles.md).

## Examples

```js
async function saveNote() {
  const fs = application.fileSystem;
  await fs.writeText(fs.files + '/note.txt', 'Jot it down');
  console.log(await fs.readText(fs.files + '/note.txt'));
}
saveNote();
```

**Result**: the console prints `Jot it down`.

## Corresponding Android API

`Context.getFilesDir()`. Here it is a path string, not a `File`.

## See also

- [`noBackupFiles`](nobackupfiles.md): files that do not go into backups
- [Choose a directory](../../guides/files.md#choose-a-directory)
