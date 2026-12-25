---
type: reference
native: "android.content.Context#getNoBackupFilesDir"
---

# `FileSystem`: `noBackupFiles` property

The read-only **`noBackupFiles`** property is the absolute path of the directory for files that do not go into backups. Files that only make sense on this phone belong here, such as an identifier specific to this phone.

## Value

A string. It starts with `/`, has no trailing `/`, and ends with `/no_backup`.

- Readable: yes.
- Writable: no. Assigning to it throws a `TypeError`.
- It does not change while the app is running, so there is no change notification.
- It is under the same app directory as [`files`](files.md) and [`cache`](cache.md).
- The system does not delete the files in it.
- It does not go into Android's automatic backup, so after restoring a backup on a new phone the files here are not there.

Before writing into it, use [`makeDirectory()`](makedirectory.md) to create a subdirectory of your own, and do not worry about whether this directory itself exists.

## Examples

```js
async function saveDeviceId() {
  const fs = application.fileSystem;
  const dir = fs.noBackupFiles + '/device';
  await fs.makeDirectory(dir);
  await fs.writeText(dir + '/id.txt', crypto.randomUUID());
  console.log((await fs.readText(dir + '/id.txt')).length);
}
saveDeviceId();
```

**Result**: the console prints `36`, the length of a UUID.

## Corresponding Android API

`Context.getNoBackupFilesDir()`. Here it is a path string, not a `File`.

## See also

- [`files`](files.md): files that go into backups
- [Choose a directory](../../guides/files.md#choose-a-directory)
