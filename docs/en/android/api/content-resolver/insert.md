---
type: reference
native: "android.content.ContentResolver#insert"
---

# `ContentResolver`: `insert()` method

The **`insert()`** method adds a row to a collection in the background and fulfills with the new row's address.

Collections and rows are how the app that keeps content organizes it: in the system's media store, for example, images are one collection and each image is a row in it. Collections and rows each have their own `content://` address; rows have columns, such as the file name and the MIME type. See [Collections and rows](../content-resolver.md#collections-and-rows).

## Syntax

```
insert(uri, values)
```

### Parameters

**`uri`**

The collection's address, a string. It is converted as a string (`String()`) first. The addresses of the system's media collections are in [`MediaStore`](../media-store.md); to save an image, for example, use `MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)`.

**`values`**

The values of the new row's columns, an object: each key is a column name and each value is that column's value. The column names of the system's media store are in [`MediaStore.MediaColumns`](../media-store/mediacolumns.md); write them as computed property names: `{ [MediaStore.MediaColumns.DISPLAY_NAME]: 'receipt.png' }`.

| Value | Stored as |
| --- | --- |
| A string | Text |
| A safe integer (a number for which `Number.isSafeInteger()` is `true`) | An integer |
| Any other finite number | A decimal |
| A boolean | A boolean |
| `null` | An empty value |
| A `Uint8Array` | A run of bytes |
| `undefined` | The column is not written |

Any other value (a function, `NaN`, `Infinity`, an object other than a `Uint8Array`) and an empty column name are a `TypeError`. Which columns can be written, and what values each takes, is decided by the app that keeps the content.

### Return value

A `Promise<string | null>`.

- Added: it fulfills with the new row's address; rows in the system's media store, for example, start with `content://media/`. Use this address to [`write()`](write.md) the content, [`update()`](update.md) columns and [`delete()`](delete.md) the row.
- The app that keeps the content added the row but gave no address: `null`.

`insert()`, `update()`, `delete()` and `write()` run in the background; the interface keeps responding meanwhile. They run one after another, in the order they were called.

When the row can't be added, the `Promise` is rejected with a [`DOMException`](../dom-exception.md). Use `name` to tell what went wrong:

| `name` | When | `message` |
| --- | --- | --- |
| `'NotAllowedError'` | The app that keeps the content doesn't let this App add it | `insert: this App may not do this: <address>` |
| `'NotFoundError'` | The app that keeps the content says there is nothing at this address | `insert: there is nothing at this address: <address>` |
| `'QuotaExceededError'` | The phone's storage is full | `insert: no space left on the device: <address>` |
| `'OperationError'` | Another reason, such as no app being behind the address, or a wrong column value | `insert: the provider refused: <address>` |

`cause` is an `Error`: `cause.name` is the class name of the exception Java threw, such as `'SecurityException'` or `'IllegalArgumentException'`; `cause.message` is Java's description.

When there isn't enough memory, it is rejected with `RangeError`: `out of memory: …`.

### Exceptions

It doesn't throw on the spot. Wrong arguments reject the `Promise` with `TypeError`:

- Fewer than two arguments: `Failed to execute 'insert' on 'ContentResolver': 2 arguments required, but only 1 present.`
- `values` is not an object: `Failed to execute 'insert' on 'ContentResolver': values must be an object, got "x"` (after `got` comes the value passed)
- A column name is the empty string: `Failed to execute 'insert' on 'ContentResolver': a column name is empty`
- A value is `NaN` or `Infinity`: `Failed to execute 'insert' on 'ContentResolver': column "width" is not a finite number`
- A value is not of a type in the table above: `Failed to execute 'insert' on 'ContentResolver': column "title" has an unsupported value Function; expected a string, a number, a boolean, null or a Uint8Array`

## Description

Adding the App's own files to the system's media store needs no permission. Saving a file takes three steps: `insert()` a row whose [`IS_PENDING`](../media-store/mediacolumns.md) is 1, `write()` the file's content, then `update()` `IS_PENDING` to 0. While `IS_PENDING` is 1, other apps can't see the file, so a half-written file never shows up in the gallery.

## Examples

### Save an image to the gallery

```js
async function saveRedSquare() {
  const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
  bitmap.eraseColor('#ff0000');
  const png = await bitmap.compress({ format: 'png' });

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const collection = MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
  const uri = await resolver.insert(collection, {
    [columns.DISPLAY_NAME]: 'red-square.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.RELATIVE_PATH]: 'Pictures/MyApp',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.write(uri, png);
  await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  console.log(uri);
}
saveRedSquare();
```

**Effect**

- The console prints the new row's address, which starts with `content://media/`.
- A red 64 × 64 pixel square is saved to the `Pictures/MyApp` directory of the phone's shared storage.

### A wrong column name

```js
application.contentResolver
  .insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), { '': 1 })
  .catch((err) => console.log(err instanceof TypeError, err instanceof Error ? err.message : ''));
```

**Result**: The console prints `true Failed to execute 'insert' on 'ContentResolver': a column name is empty`.

## Corresponding Android API

`ContentResolver.insert(Uri, ContentValues)`. Java runs it on the calling thread and returns a `Uri`; here it runs in the background and returns a `Promise`, and the address is a string. `ContentValues` becomes a plain object: a safe integer goes to Java as a `Long`, any other number as a `Double`, a `Uint8Array` as a `byte[]`, and `null` is `putNull()`. The `SecurityException` Java throws corresponds to `NotAllowedError`, and `FileNotFoundException` to `NotFoundError`.

## See also

- [Letting the user pick photos, saving images to the gallery](../../guides/photos.md): the full way to save an image to the gallery
- [`write()`](write.md): write the new row's content
- [`update()`](update.md): change column values
- [`MediaStore`](../media-store.md): the system media store's collection addresses and column names
- [`ContentResolver`](../content-resolver.md)
