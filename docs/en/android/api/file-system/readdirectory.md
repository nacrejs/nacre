---
type: reference
native: "java.nio.file.Files#newDirectoryStream"
---

# `FileSystem`: `readDirectory()` method

The **`readDirectory()`** method lists the names of the entries in a directory.

## Syntax

```
readDirectory(path)
```

### Parameters

**`path`**

The absolute path of the directory, a non-empty string that starts with `/`. See [Paths](../file-system.md#paths). It can be a directory in [`assets`](assets.md), including `assets` itself.

### Return value

`Promise<string[]>`, fulfilled with an array of names.

- Only names, without paths. For a full path, join it yourself: `dir + '/' + name`.
- Only this level is listed, with both files and subdirectories; it does not list inside subdirectories.
- The order is not fixed; if you need an order, sort them yourself.
- An empty directory fulfills with an empty array.
- When `path` is a file, it is rejected with `name` being `'TypeMismatchError'`.
- When `path` does not exist, it is rejected with `name` being `'NotFoundError'`.
- For other failures, see [What you get on errors](../file-system.md#what-you-get-on-errors).

### Exceptions

**`TypeError`**

Thrown on the spot, without returning a `Promise`:

- `path` is not a string, or is an empty string: `readDirectory: path must be a non-empty string`.
- `path` does not start with `/`: `readDirectory: path must be absolute (start with '/'), got '<path>'`.

## Examples

```js
async function list() {
  const fs = application.fileSystem;
  const dir = fs.files + '/list-demo';
  await fs.makeDirectory(dir + '/b');
  await fs.writeText(dir + '/t.txt', 'Content');
  const names = await fs.readDirectory(dir);
  console.log(names.slice().sort().join(','));
}
list();
```

**Result**: the first time it runs, the console prints `b,t.txt`. Both the subdirectory `b` and the file `t.txt` are listed.

## Corresponding Android API

`Files.newDirectoryStream(path)`, taking `getFileName()` of each entry; for a directory in `assets`, `AssetManager.list()`. Java runs synchronously; here the listing runs in the background and returns a `Promise`.

## See also

- [`stat()`](stat.md): tell whether each entry is a file or a directory
- [List what is in a directory](../../guides/files.md#list-what-is-in-a-directory)
