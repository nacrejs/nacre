---
type: reference
native: java.nio.file.Files
status: partial
---

# `FileSystem`

**`FileSystem`** represents the app's own file storage. It gives the paths of four directories (three that can be read and written, and one that is where the project's `assets/` sits in the install package, read-only), and provides methods to read files, write files, create directories, list directories, delete, move, copy, and look up file information.

There is only one `FileSystem` in an app, and you get it from [`application.fileSystem`](application/filesystem.md). It does not depend on an activity, so you can use it at the top level of `main.js`.

The read and write methods all return a `Promise`. Reading and writing happen on a background thread, and the UI keeps responding meanwhile. Several operations issued at the same time each proceed on their own, and they do not necessarily finish in the order they were called; to do things in order, `await` them one by one. On failure the `Promise` is rejected, and it never fulfills with `false` or `null`; for the rejection value, see [What you get on errors](#what-you-get-on-errors).

User settings and small amounts of state belong in [`application.storage`](shared-preferences.md). For how to choose a directory and how to read and write, see the guide [Read and write files](../guides/files.md).

**Inheritance**: `FileSystem` does not inherit from any class.

## Constructor

It cannot be created with `new`: `new FileSystem()` throws a `TypeError` with the message `Illegal constructor: FileSystem is created by the system, not by new`. The only instance comes from [`application.fileSystem`](application/filesystem.md).

## Instance properties

The absolute paths of four directories, without a trailing `/`. The values do not change while the app is running.

| Property | Description |
| --- | --- |
| [`files`](file-system/files.md) <small>read-only</small> | The app's own files. The system does not delete them, and they go into backups by default |
| [`noBackupFiles`](file-system/nobackupfiles.md) <small>read-only</small> | Files that do not go into backups. The system does not delete them |
| [`cache`](file-system/cache.md) <small>read-only</small> | Content that can be obtained again. The system deletes it when the phone is low on storage |
| [`assets`](file-system/assets.md) <small>read-only</small> | Where the project's `assets/` sits in the install package, always `'/android_asset/app'`. Read-only |

## Instance methods

The path parameter of every method must be a non-empty string that starts with `/`. If it is not, the method **throws on the spot** a `TypeError` and does not return a `Promise`:

- Not a string, or an empty string: `<method name>: path must be a non-empty string`, for example `readText: path must be a non-empty string`.
- Does not start with `/`: `<method name>: path must be absolute (start with '/'), got '<path>'`, for example `readText: path must be absolute (start with '/'), got 'notes/a.txt'`.

Reading and writing:

| Method | Description |
| --- | --- |
| [`readText()`](file-system/readtext.md) | Reads the text of a whole file as UTF-8 |
| [`readBytes()`](file-system/readbytes.md) | Reads the bytes of a whole file |
| [`writeText()`](file-system/writetext.md) | Writes text as UTF-8, replacing the whole file |
| [`writeBytes()`](file-system/writebytes.md) | Writes the bytes in a `Blob`, replacing the whole file |

Managing directories and files:

| Method | Description |
| --- | --- |
| [`exists()`](file-system/exists.md) | Whether there is a file or directory at the path |
| [`stat()`](file-system/stat.md) | Size, whether it is a directory, and the last modified time |
| [`makeDirectory()`](file-system/makedirectory.md) | Creates a directory, creating the intermediate levels too |
| [`readDirectory()`](file-system/readdirectory.md) | The names of the entries in a directory |
| [`remove()`](file-system/remove.md) | Deletes a file, or deletes a directory together with everything in it |
| [`move()`](file-system/move.md) | Moves or renames |
| [`copy()`](file-system/copy.md) | Copies a file or directory |

## Paths

A path is a string holding an absolute path, put together from a directory property, a `/` and a file name:

```js
const fs = application.fileSystem;
const path = fs.files + '/notes/today.txt';
console.log(path.startsWith('/'));
```

**Result**: the console prints `true`. `path` is the absolute path of `today.txt` in the `notes` subdirectory of the `files` directory. File and directory names can be in Chinese.

- A directory property has no trailing `/`; add it yourself when joining.
- A path may contain `..`, which goes up one level by the usual rules.
- When a path points outside the app's directories, to a place the app has no permission for, the operation is rejected with `name` being `'NotAllowedError'`: for example, writing to `/data/acceptance.txt`.
- When you save the location of a file, save only the part after the directory property (for example `'/notes/today.txt'`) and join it with the directory property when you use it. The absolute path of a directory looks like `/data/user/0/<package name>/files` on a Pixel 6 (Android 17); do not make your code depend on its shape.

After the app's process ends and the app is opened again, the files in `files` are still there. When the user uninstalls the app, the files in the first three directories are deleted along with the app.

## What you get on errors

When an operation fails, the `Promise` is rejected, and the rejection value is a [`DOMException`](dom-exception.md) (called `FileSystemError` in the type definitions):

| Property | Type | Meaning |
| --- | --- | --- |
| `name` | `string` | What went wrong; the values are in the table below. Use it to decide |
| `message` | `string` | `<method name>: <description>: <path>`, for example `readText: no such file or directory: /data/user/0/com.example.shop/files/a.txt`. The path is the method's first argument. Only suitable for logging |
| `code` | `number` | The old Web numeric code for `name`, for example `8` for `'NotFoundError'`. See [`DOMException`](dom-exception.md#names-the-runtime-gives) |
| `cause` | `Error` | The exception Java threw: `cause.name` is the exception's class name (for example `'NoSuchFileException'`), and `cause.message` is the description Java gave |

The values of `name`:

| `name` | When | The description in `message` |
| --- | --- | --- |
| `'NotFoundError'` | The file or directory does not exist; when writing a file, the parent directory does not exist | `no such file or directory` |
| `'NotAllowedError'` | No permission to read or write | `permission denied` |
| `'InvalidModificationError'` | There is already something at the target: the target of `move()` or `copy()`, or a file at the place where `makeDirectory()` should create a directory | `something already exists at the destination` |
| `'NoModificationAllowedError'` | Writing, deleting or moving in [`assets`](file-system/assets.md) | `read-only` |
| `'TypeMismatchError'` | The kind of path is wrong: listing a file as a directory, or a file name that contains `\0` | `not the expected kind of path` |
| `'QuotaExceededError'` | The phone's storage is full | `no space left on the device` |
| `'OperationError'` | None of the above. Look at `cause.name` then | `failed` |

For the first five rows, `cause.name` is, respectively, `NoSuchFileException` (`FileNotFoundException` when reading a file that does not exist in `assets`), `AccessDeniedException`, `FileAlreadyExistsException`, `ReadOnlyFileSystemException`, and `NotDirectoryException` or `InvalidPathException`.

```js
async function readMissing() {
  const fs = application.fileSystem;
  try {
    await fs.readText(fs.files + '/missing.txt');
  } catch (err) {
    const e = /** @type {FileSystemError} */ (err);
    console.log(e.name, e.code, e.cause.name);
  }
}
readMissing();
```

**Result**: the console prints `NotFoundError 8 NoSuchFileException`.

## File size

Reading and writing both handle the whole file in one go: the read methods read the whole file into memory, and the content to write also has to be wholly in memory first, so the file size you can handle is limited by available memory.

A write goes to a temporary file in the same directory first, and when it is done the temporary file replaces the target, so if an error happens halfway through the write, the original file is unchanged.

## Examples

The code below saves a note into the `files` directory and reads it back. File reading and writing involve no UI, so this code runs as is at the top level of `main.js`.

```js
const fs = application.fileSystem;

async function main() {
  // 1. Put together the paths of the directory and the file
  const dir = fs.files + '/notes';
  const path = dir + '/first.txt';

  // 2. Create the directory first. No error if it already exists
  await fs.makeDirectory(dir);

  // 3. Write the text
  await fs.writeText(path, 'Hello Nacre');

  // 4. Read it back
  const text = await fs.readText(path);
  console.log('Content:', text);

  // 5. Look up the file information
  const info = await fs.stat(path);
  console.log('Size:', info.size, 'bytes');
}

main().catch((err) => {
  console.log('Error:', String(err));
});
```

**Result**

- The console prints `Content: Hello Nacre`.
- Then it prints `Size: 11 bytes`. All 11 characters take 1 byte each.
- After the app's process ends and the app is opened again, `files/notes/first.txt` is still there.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `context.getFilesDir()` | `fs.files` |
| `context.getNoBackupFilesDir()` | `fs.noBackupFiles` |
| `context.getCacheDir()` | `fs.cache` |
| `context.getAssets().open("app/…")` | `await fs.readBytes(fs.assets + '/…')` |
| `Files.readAllBytes(path)`, then decoded as UTF-8 | `await fs.readText(path)` |
| `Files.readAllBytes(path)` | `await fs.readBytes(path)` |
| `Files.write(path, text.getBytes(UTF_8))` | `await fs.writeText(path, text)` |
| `Files.write(path, bytes)` | `await fs.writeBytes(path, blob)` |
| `Files.exists(path)` | `await fs.exists(path)` |
| `Files.readAttributes(path, BasicFileAttributes.class)` | `await fs.stat(path)` |
| `Files.createDirectories(path)` | `await fs.makeDirectory(path)` |
| `Files.newDirectoryStream(path)` | `await fs.readDirectory(path)` |
| `Files.delete(path)`; for a directory you must delete its contents first | `await fs.remove(path)`; a directory is deleted together with its contents |
| `Files.move(from, to)` | `await fs.move(from, to)` |
| `Files.copy(from, to)`; for a directory it only creates an empty directory | `await fs.copy(from, to)`; a directory is copied together with its contents |
| Throws `IOException` | The `Promise` is rejected with a `DOMException`, and the Java exception is on `err.cause`: `err.cause.name` is its class name |

These Java methods run synchronously on the calling thread; here they all run on a background thread and return a `Promise`.

## See also

- [Read and write files](../guides/files.md): choosing a directory, storing JSON, caching downloaded images, handling errors by category
- [`application.fileSystem`](application/filesystem.md): where to get it
- [`Blob`](blob.md): the value `writeBytes()` takes
- [`SharedPreferences`](shared-preferences.md): settings and small amounts of state belong there
