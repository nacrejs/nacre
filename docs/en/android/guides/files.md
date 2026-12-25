# Read and write files

This guide covers how to use [`application.fileSystem`](../api/file-system.md) to save and read files: choosing a directory, reading the files the project ships, storing JSON, caching downloaded content, and handling errors. The details of each method are on the reference pages of [`FileSystem`](../api/file-system.md).

## Choosing between the two kinds of storage

| Data to save | Which to use | Why |
| --- | --- | --- |
| User settings, switches, where the user last was | [`application.storage`](../api/shared-preferences.md) | Synchronous reads and writes; a value can be a number, boolean, array or object directly |
| Downloaded files, image caches, large amounts of business data, binary content | [`application.fileSystem`](../api/file-system.md) | Saved as files, with reads and writes in the background; you can choose which directory to put them in |

## Recommended practice

- **Choose the directory by "can it be obtained again if lost".** What can be downloaded or computed again goes in `cache`, which the system may clear when the phone is low on storage, so the space the app takes does not only ever grow. What cannot be obtained again goes in `files`; what only makes sense on this phone and should not follow the user to a new phone goes in `noBackupFiles`.
- **Before reading a file in `cache`, check whether it is still there.** The system may already have deleted it. Code that reads a cache needs a "download again if it is not there" path.
- **Store large amounts of structured data as a JSON file, not in [`application.storage`](../api/shared-preferences.md).** `application.storage` is for settings, and it reads and writes synchronously on the main thread. For hundreds or thousands of records, save a file with `writeText(path, JSON.stringify(data))`.
- **Call `makeDirectory()` before writing a file.** Writing a file does not create the directory it is in. `makeDirectory()` creates the intermediate levels too, and does not raise an error if the directory already exists.
- **`await` operations on the same file one by one.** Several operations issued at the same time each proceed in the background, and the order in which they finish is not fixed.

## A first example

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

The code in each section below sits in an `async` function and uses `fs`. To try one section on its own, write this line first:

```js
const fs = application.fileSystem;
```

## Choose a directory

Android gives each app its own storage space, with a few directories that have fixed purposes. `application.fileSystem` gives their paths in three read-only properties:

| Property | What goes there | Does the system delete it | Does it go into backups |
| --- | --- | --- | --- |
| [`files`](../api/file-system/files.md) | The app's own data and content the user creates: databases, state files, notes | No | Yes, by default |
| [`noBackupFiles`](../api/file-system/nobackupfiles.md) | What only makes sense on this phone: an identifier specific to this phone, a sign-in state that can be obtained again | No | No |
| [`cache`](../api/file-system/cache.md) | Content that can be obtained again: downloaded images, cached API responses | Yes, when the phone is low on storage | No |

The two columns "Does the system delete it" and "Does it go into backups" come from Android's definitions of these directories.

The `files` directory already exists, so you can write into it directly. For the other two directories, before writing into them use `makeDirectory()` to create a subdirectory of your own.

## Use the files the project ships

The files in the project's `assets/` directory are packed into the install package, and you read them through the fourth property, [`assets`](../api/file-system/assets.md): the project's `assets/config/rates.json` is `fs.assets + '/config/rates.json'` in the app.

```js
async function loadRates() {
  /** @type {Record<string, number>} */
  const rates = JSON.parse(await fs.readText(fs.assets + '/config/rates.json'));
  console.log(Object.keys(rates).length);
}
```

**Result**: it prints how many entries `rates.json` has.

Files in `assets` can only be read. To change one, first copy it to `files` with [`copy()`](../api/file-system/copy.md) and then change it:

```js
async function copyRatesOnce() {
  const target = fs.files + '/rates.json';
  if (!(await fs.exists(target))) {
    await fs.copy(fs.assets + '/config/rates.json', target);
  }
}
```

**Result**: the first time it runs, the file is copied out, and after that what you change is `files/rates.json`, while the one in `assets` stays the same.

After you change the project's `assets/`, run `nacre generate` again and then build, so the new files get into the install package.

## Save and read a JSON value

```js
async function saveOrders() {
  const dataPath = fs.files + '/orders.json';

  await fs.writeText(dataPath, JSON.stringify([{ id: 1, total: 99.5 }]));

  /** @type {{ id: number, total: number }[]} */
  const orders = JSON.parse(await fs.readText(dataPath));
  console.log(orders.length, orders[0]?.total);
}
```

**Result**: it prints `1 99.5`.

## Use default content when the file does not exist

```js
async function loadSettings() {
  const settingsPath = fs.files + '/settings.json';

  let settingsText = '{}';
  if (await fs.exists(settingsPath)) {
    settingsText = await fs.readText(settingsPath);
  }
  console.log(settingsText);
}
```

**Result**: when the file exists it prints its content, and when it does not it prints `{}`.

What each operation does when it meets a file or directory that does not exist:

| Operation | Result |
| --- | --- |
| Reading a file that does not exist (`readText()`, `readBytes()`) | The `Promise` is rejected, with `name` being `'NotFoundError'` |
| Looking up a path that does not exist (`stat()`) | The `Promise` is rejected, with `name` being `'NotFoundError'` |
| Deleting a path that does not exist (`remove()`) | The `Promise` is rejected, with `name` being `'NotFoundError'` |
| Writing a file into a directory that does not exist (`writeText()`, `writeBytes()`) | The directory is not created automatically. The `Promise` is rejected, with `name` being `'NotFoundError'` |
| Listing a directory that does not exist (`readDirectory()`) | The `Promise` is rejected, with `name` being `'NotFoundError'` |
| Checking whether it exists (`exists()`) | Gives `false`, without rejecting |

## Save downloaded images into the cache directory

Read what [`fetch()`](../api/fetch.md) fetched into a `Blob` with `blob()`, and hand it straight to [`writeBytes()`](../api/file-system/writebytes.md).

```js
async function cacheAvatar() {
  const cacheDir = fs.cache + '/images';
  const imagePath = cacheDir + '/avatar.png';

  if (!(await fs.exists(imagePath))) {
    const response = await fetch('https://example.com/avatar.png');
    if (!response.ok) throw new Error('Download failed: ' + response.status);
    const blob = await response.blob();
    await fs.makeDirectory(cacheDir);
    await fs.writeBytes(imagePath, blob);
  }
  const imageInfo = await fs.stat(imagePath);
  console.log('Cached image:', imageInfo.size, 'bytes');
}
```

**Result**: the first time it runs, the image is downloaded and saved, and after that the file is already there and is not downloaded again. Both cases print the image's size in bytes. After the system clears the cache directory, the next run downloads it again.

Replace the URL with the address of your own image.

## Write and read binary data

The second parameter of `writeBytes()` is a [`Blob`](../api/blob.md). If what you have is a `Uint8Array` or `ArrayBuffer`, wrap it first with `new Blob([...])`. `readBytes()` gives an `ArrayBuffer`.

```js
async function roundTripBytes() {
  const binPath = fs.cache + '/bytes.bin';
  await fs.writeBytes(binPath, new Blob([new Uint8Array([0, 1, 2, 253, 254, 255])]));

  const bytes = new Uint8Array(await fs.readBytes(binPath));
  console.log(bytes.length, bytes.join(','));
}
```

**Result**: it prints `6 0,1,2,253,254,255`.

## Add content at the end of a file

Writing replaces the whole file; there is no append write. Read it out, join the content, and write the whole thing back.

```js
async function appendLine() {
  const logPath = fs.files + '/log.txt';
  const old = (await fs.exists(logPath)) ? await fs.readText(logPath) : '';
  await fs.writeText(logPath, old + 'A new line\n');
}
```

**Result**: each call adds one more line `A new line` at the end of `log.txt`.

The bigger the file, the more content is read out and written back each time. For data that keeps growing, such as a log, split it into several files by day or by number of entries.

## List what is in a directory

```js
async function listDemo() {
  const listDir = fs.files + '/list-demo';
  await fs.makeDirectory(listDir + '/sub');
  await fs.writeText(listDir + '/a.txt', 'a');

  const names = await fs.readDirectory(listDir);
  console.log(names.slice().sort().join(','));
}
```

**Result**: the first time it runs, it prints `a.txt,sub`.

What you get is names, not full paths; only this level is listed; the order is not fixed, so sort them yourself when you need a fixed order. To tell which is a directory, call [`stat()`](../api/file-system/stat.md) on each entry and look at `isDirectory`.

## Copy, move, delete

```js
async function copyMoveRemove() {
  const src = fs.files + '/src.txt';
  await fs.writeText(src, 'Content');

  await fs.copy(src, fs.files + '/copy.txt');
  await fs.move(fs.files + '/copy.txt', fs.files + '/moved.txt');
  console.log(await fs.exists(fs.files + '/copy.txt'));

  await fs.remove(src);
  await fs.remove(fs.files + '/moved.txt');
}
```

**Result**: the first time it runs, it prints `false`. After `copy.txt` was moved away, there is no file at its old location. In the end both files are deleted.

- `copy()` and `move()` do not overwrite: when there is already something at the target, they are rejected with `name` being `'InvalidModificationError'`. So when the code above runs a second time and `moved.txt` is still there, `move()` is rejected. To replace it, `remove()` the target first.
- When the argument of `copy()` or `remove()` is a directory, everything in it is copied or deleted along with it.

## Handle errors by category

```js
async function readMaybe() {
  try {
    await fs.readText(fs.files + '/maybe-missing.txt');
  } catch (err) {
    const e = /** @type {FileSystemError} */ (err);
    if (e.name === 'NotFoundError') {
      console.log('The file does not exist');
    } else {
      console.log('Other error:', e.name, e.cause.name, e.cause.message);
    }
  }
}
```

**Result**: when the file does not exist it prints `The file does not exist`. For other errors it prints the category, and the class name and description of the Java exception.

For all the values of `name`, see [What you get on errors](../api/file-system.md#what-you-get-on-errors). Decide with `name`, not `message`: `message` is a description for people to read, and it contains the path.

## See also

- [`FileSystem`](../api/file-system.md): all the properties and methods
- [Save user settings](save-settings.md): settings and small amounts of state go in `application.storage`
- [`fetch()`](../api/fetch.md): download content
