---
type: reference
native: "java.nio.file.Files#move"
---

# `FileSystem`: `move()` method

The **`move()`** method moves a file or directory to another location. It is also used to rename.

## Syntax

```
move(from, to)
```

### Parameters

**`from`**

The absolute path of the file or directory to move, a non-empty string that starts with `/`.

**`to`**

The absolute path of the location to move to, including the new name, a non-empty string that starts with `/`. It is not "which directory to move into": to move `a.txt` into `dir`, write `dir + '/a.txt'`.

For both paths, see [Paths](../file-system.md#paths).

### Return value

`Promise<void>`, fulfilled with `undefined` when the move is done.

- After the move, `from` is gone and the content is at `to`.
- **It does not overwrite**: when there is already something at `to`, it is rejected with `name` being `'InvalidModificationError'`, and neither side changes. To replace it, [`remove()`](remove.md) `to` first.
- When `from` or `to` is in [`assets`](assets.md), it is rejected with `name` being `'NoModificationAllowedError'`, and the files in `assets` are still there. To take something out of `assets`, use [`copy()`](copy.md).
- For other failures, see [What you get on errors](../file-system.md#what-you-get-on-errors).

### Exceptions

**`TypeError`**

Thrown on the spot, without returning a `Promise`:

- `from` or `to` is not a string, or is an empty string: `move: path must be a non-empty string`.
- `from` or `to` does not start with `/`: `move: path must be absolute (start with '/'), got '<path>'`.

## Examples

```js
async function rename() {
  const fs = application.fileSystem;
  const from = fs.files + '/draft.txt';
  const to = fs.files + '/final.txt';
  await fs.writeText(from, 'Final copy');
  if (await fs.exists(to)) await fs.remove(to);
  await fs.move(from, to);
  console.log(await fs.exists(from), await fs.readText(to));
}
rename();
```

**Result**: the console prints `false Final copy`.

## Corresponding Android API

`Files.move(from, to)`, without `REPLACE_EXISTING`, so it does not overwrite. When the target already exists, Java throws `FileAlreadyExistsException`; here the `Promise` is rejected and `cause.name` is `'FileAlreadyExistsException'`. Java runs synchronously; here it runs in the background and returns a `Promise`.

## See also

- [`copy()`](copy.md): copy, leaving the original
- [Copy, move, delete](../../guides/files.md#copy-move-delete)
