---
type: reference
native: android.content.res.AssetManager
---

# `FileSystem`: `assets` property

The read-only **`assets`** property is where the project's `assets/` directory sits in the install package. Use it to build paths, and the methods of `FileSystem` can read the files the project ships.

## Value

A string, always `'/android_asset/app'`.

- Readable: yes.
- Writable: no. Assigning to it throws a `TypeError`.
- The project's `assets/` is packed into the install package at `nacre generate`, so after you change a file in `assets/`, run `nacre generate` again and then build.
- There is no such directory on the phone: the project's files are in the install package, not on disk. Only the methods of `FileSystem` recognize this prefix.

## What you can do

| Method | In `assets` |
| --- | --- |
| [`readText()`](readtext.md), [`readBytes()`](readbytes.md) | Can read |
| [`exists()`](exists.md) | Works, for both files and directories |
| [`stat()`](stat.md) | Works. `modified` is `null`: a file in the install package has no modified time. The `size` of a directory is `0` |
| [`readDirectory()`](readdirectory.md) | Can list a directory, including `assets` itself |
| [`copy()`](copy.md) | Can copy out of here, files and directories alike |
| [`writeText()`](writetext.md), [`writeBytes()`](writebytes.md), [`makeDirectory()`](makedirectory.md), [`remove()`](remove.md), copying in, [`move()`](move.md) in or out | Rejected, with `name` being `'NoModificationAllowedError'` and `cause.name` being `'ReadOnlyFileSystemException'`. After a rejection the files here are unchanged |

- Reading a file that does not exist gives a `name` of `'NotFoundError'` and a `cause.name` of `'FileNotFoundException'`.
- `..` in a path goes up one level as usual: `fs.assets + '/images/../data/hello.txt'` reads `assets/data/hello.txt`.

Other APIs that read project resources take a path relative to `assets/`, without this prefix: [`Typeface.createFromAsset()`](../typeface.md), [`AImageDecoder`](../a-image-decoder.md).

## Examples

The project has a file `assets/data/hello.txt` whose content is `Hello assets` plus a newline.

```js
async function readBundled() {
  const fs = application.fileSystem;
  const path = fs.assets + '/data/hello.txt';
  console.log(JSON.stringify(await fs.readText(path)));
  const info = await fs.stat(path);
  console.log(info.size, info.modified);
}
readBundled();
```

**Result**: the console prints `"Hello assets\n"`, then `13 null`. All 13 characters take 1 byte each.

To change a file the project ships, copy it to a directory that can be written first:

```js
async function copyDefaults() {
  const fs = application.fileSystem;
  const target = fs.files + '/data';
  if (!(await fs.exists(target))) {
    await fs.copy(fs.assets + '/data', target);
  }
  console.log((await fs.readDirectory(target)).join(','));
}
copyDefaults();
```

**Result**: the first time it runs, all of `assets/data` is copied to `files/data`, and the console prints `hello.txt`. After that, the files in `files/data` can be changed.

## Corresponding Android API

The `AssetManager` you get from `Context.getAssets()`: `open("app/data/hello.txt")`, `list("app/data")`. The project's `assets/` sits in `app/` under the install package's `assets/`. `AssetManager` is not exposed here; a fixed path prefix lets the methods of `FileSystem` do the reading.

## See also

- [`copy()`](copy.md): copy out of here
- [Read and write files](../../guides/files.md)
