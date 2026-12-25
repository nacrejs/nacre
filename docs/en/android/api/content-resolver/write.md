---
type: reference
native: "android.content.ContentResolver#openOutputStream"
---

# `ContentResolver`: `write()` method

The **`write()`** method writes a run of bytes as the content at an address in the background, such as the content of a file in the system's media store.

## Syntax

```
write(uri, data)
write(uri, data, options)
```

### Parameters

**`uri`**

The address to write to, a string, usually the row address [`insert()`](insert.md) fulfilled with. It is converted as a string (`String()`) first.

**`data`**

The bytes to write: a [`Blob`](../blob.md), an `ArrayBuffer`, or a view of an `ArrayBuffer` (a typed array such as `Uint8Array`, or a `DataView`). An `ArrayBuffer` or a view is copied at the moment of the call; changing it afterwards doesn't affect what is written.

**`options`** <small>optional</small>

An object. When it is not passed, or is `null` or `undefined`, its members take their defaults.

**`options.append`** <small>optional</small>

Whether to write after the existing content, a boolean converted with `Boolean()`.

- `false`: clear the existing content first, then write. The default.
- `true`: leave the existing content as it is and write after it.

### Return value

A `Promise<undefined>` that fulfills once the bytes are written.

- Writing happens on a background thread; the interface keeps responding meanwhile.
- Together with `insert()`, `update()` and `delete()`, it runs one after another in the order called: a later call starts only after the earlier one is done.

When the content can't be written, the `Promise` is rejected with a [`DOMException`](../dom-exception.md):

| `name` | When | `message` |
| --- | --- | --- |
| `'NotAllowedError'` | The app that keeps the content doesn't let this App write it; addresses from the photo picker, for example, can only be read | `write: this App may not do this: <address>` |
| `'NotFoundError'` | There is nothing at the address, such as when no app is behind it | `write: there is nothing at this address: <address>` |
| `'QuotaExceededError'` | The phone's storage is full | `write: no space left on the device: <address>` |
| `'OperationError'` | Another reason | `write: the provider refused: <address>` |

`cause` is an `Error`: `cause.name` is the class name of the exception Java threw, `'FileNotFoundException'` for `NotFoundError` and `'SecurityException'` for `NotAllowedError`; `cause.message` is Java's description.

When there isn't enough memory, it is rejected with `RangeError`: `out of memory: …`.

### Exceptions

It doesn't throw on the spot. Wrong arguments reject the `Promise` with `TypeError`:

- Fewer than two arguments: `Failed to execute 'write' on 'ContentResolver': 2 arguments required, but only 1 present.`
- `data` is not of a type that can be written: `Failed to execute 'write' on 'ContentResolver': data must be a Blob, an ArrayBuffer or an ArrayBufferView, got 42` (after `got` comes the value passed)
- `options` is not an object: `Failed to execute 'write' on 'ContentResolver': options must be an object, got true`

## Description

- When saving a file to the system's media store, first `insert()` a row whose [`IS_PENDING`](../media-store/mediacolumns.md) is 1, and after `write()` use [`update()`](update.md) to change it to 0. Other apps can't see the file while it is being written.
- When writing fails partway, delete the row with [`delete()`](delete.md) rather than leave a file with incomplete content.

## Examples

### Write an image's content into the gallery

```js
async function saveGreenSquare() {
  const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
  bitmap.eraseColor('#00ff00');
  const png = await bitmap.compress({ format: 'png' });

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'green-square.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  try {
    await resolver.write(uri, png);
  } catch (err) {
    await resolver.delete(uri);
    throw err;
  }
  await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  const back = await resolver.read(uri);
  console.log(back.size === png.size);
}
saveGreenSquare();
```

**Result**: The console prints `true`: the number of bytes read back equals the number written.

### Write in two parts

When the content arrives in several parts, write the first without `append` and the rest with `append: true`.

```js
async function writeInTwoParts() {
  const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
  const bytes = new Uint8Array(await (await bitmap.compress({ format: 'png' })).arrayBuffer());
  const half = Math.floor(bytes.length / 2);

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'two-parts.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.write(uri, bytes.subarray(0, half));
  await resolver.write(uri, bytes.subarray(half), { append: true });
  await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  const back = await resolver.read(uri);
  console.log(back.size === bytes.length);
}
writeInTwoParts();
```

**Result**: The console prints `true`.

## Corresponding Android API

`ContentResolver.openOutputStream(Uri, String mode)`, then writing to the stream and closing it. When `append` is `false` it is opened with `"wt"` (cleared first); when `true`, with `"wa"` (written after). Java opens it on the calling thread and gives an `OutputStream` you have to write to and close yourself; here it is written in one go, in the background. The `FileNotFoundException` Java throws corresponds to `NotFoundError`, and `SecurityException` to `NotAllowedError`.

## See also

- [`insert()`](insert.md): add a row first to get the address to write to
- [`read()`](read.md): read the content at an address
- [Letting the user pick photos, saving images to the gallery](../../guides/photos.md)
- [`ContentResolver`](../content-resolver.md)
