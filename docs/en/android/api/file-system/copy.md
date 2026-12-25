---
type: reference
native: "java.nio.file.Files#copy"
---

# `FileSystem`: `copy()` method

The **`copy()`** method copies a file or directory to another location. A directory is copied together with everything in it.

## Syntax

```
copy(from, to)
```

### Parameters

**`from`**

The absolute path of the file or directory to copy, a non-empty string that starts with `/`. It can be a file or directory in [`assets`](assets.md).

**`to`**

The absolute path of the location to copy to, including the new name, a non-empty string that starts with `/`. It is not "which directory to copy into": to copy `a.txt` into `dir`, write `dir + '/a.txt'`.

For both paths, see [Paths](../file-system.md#paths).

### Return value

`Promise<void>`, fulfilled with `undefined` when the copy is done.

- After the copy, `from` is still there, and `to` has the same content.
- A directory is copied together with its files and subdirectories, and empty subdirectories are copied too.
- **It does not overwrite**: when there is already something at `to`, it is rejected with `name` being `'InvalidModificationError'`. To replace it, [`remove()`](remove.md) `to` first.
- You can copy out of `assets`, files and directories alike; when `to` is in `assets`, it is rejected with `name` being `'NoModificationAllowedError'`.
- If an error happens partway through copying a directory, the part already copied stays at `to` and is not rolled back.
- For other failures, see [What you get on errors](../file-system.md#what-you-get-on-errors).

### Exceptions

**`TypeError`**

Thrown on the spot, without returning a `Promise`:

- `from` or `to` is not a string, or is an empty string: `copy: path must be a non-empty string`.
- `from` or `to` does not start with `/`: `copy: path must be absolute (start with '/'), got '<path>'`.

## Examples

```js
async function backup() {
  const fs = application.fileSystem;
  const dir = fs.files + '/notes';
  await fs.makeDirectory(dir);
  await fs.writeText(dir + '/a.txt', 'A note');
  const target = fs.cache + '/notes-backup';
  if (await fs.exists(target)) await fs.remove(target);
  await fs.copy(dir, target);
  console.log(await fs.readText(target + '/a.txt'));
}
backup();
```

**Result**: the console prints `A note`. The whole `notes` directory was copied to `cache/notes-backup`.

## Corresponding Android API

`Files.copy(from, to)`, without `REPLACE_EXISTING`, so it does not overwrite. Java's `copy` only creates an empty directory when copying a directory; here the directory is walked and what is inside is copied too. Copying from `assets` reads with `AssetManager.open()`. Java runs synchronously; here it runs in the background and returns a `Promise`.

## See also

- [`move()`](move.md): move, leaving nothing at the original location
- [`assets`](assets.md): copy a file the project ships to get a copy you can change
