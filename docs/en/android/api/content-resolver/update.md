---
type: reference
native: "android.content.ContentResolver#update"
---

# `ContentResolver`: `update()` method

The **`update()`** method changes a row's columns in the background and fulfills with how many rows were changed.

## Syntax

```
update(uri, values)
```

### Parameters

**`uri`**

The address of the row to change, a string, usually the one [`insert()`](insert.md) fulfilled with. It is converted as a string (`String()`) first.

There is no filter here: given a row's address, it changes that one row. Given a whole collection's address, which rows change is decided by the app that keeps the content; only give a row's address.

**`values`**

The columns to change and their new values, an object: each key is a column name and each value is the new value. Columns not written stay as they are. It is written like the `values` of [`insert()`](insert.md#parameters): strings, finite numbers, booleans, `null` and `Uint8Array`; `undefined` leaves the column unchanged.

### Return value

A `Promise<number>` that fulfills with how many rows were changed: `1` when given a row's address and the change succeeded.

Together with `insert()`, `delete()` and `write()`, it runs in the background one after another, in the order called; the interface keeps responding meanwhile.

When the row can't be changed, the `Promise` is rejected with a [`DOMException`](../dom-exception.md):

| `name` | When | `message` |
| --- | --- | --- |
| `'NotAllowedError'` | The app that keeps the content doesn't let this App change it. In the system's media store, a row that has already been deleted gives this too, as does changing a file another app saved | `update: this App may not do this: <address>` |
| `'NotFoundError'` | The app that keeps the content says there is nothing at this address | `update: there is nothing at this address: <address>` |
| `'QuotaExceededError'` | The phone's storage is full | `update: no space left on the device: <address>` |
| `'OperationError'` | Another reason, such as no app being behind the address, or a wrong column value | `update: the provider refused: <address>` |

`cause` is an `Error`: `cause.name` is the class name of the exception Java threw, and `cause.message` is Java's description.

When there isn't enough memory, it is rejected with `RangeError`: `out of memory: …`.

### Exceptions

It doesn't throw on the spot. Wrong arguments reject the `Promise` with `TypeError`:

- Fewer than two arguments: `Failed to execute 'update' on 'ContentResolver': 2 arguments required, but only 1 present.`
- `values` is not an object: `Failed to execute 'update' on 'ContentResolver': values must be an object, got "x"` (after `got` comes the value passed)
- A column name is the empty string: `Failed to execute 'update' on 'ContentResolver': a column name is empty`
- A value is `NaN` or `Infinity`: `Failed to execute 'update' on 'ContentResolver': column "width" is not a finite number`
- A value is not of a type that can be written: `Failed to execute 'update' on 'ContentResolver': column "title" has an unsupported value Function; expected a string, a number, a boolean, null or a Uint8Array`

## Examples

### Let other apps see the file once its content is written

```js
async function saveBlueSquare() {
  const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
  bitmap.eraseColor('#0000ff');
  const png = await bitmap.compress({ format: 'png' });

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'blue-square.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.write(uri, png);
  const changed = await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  console.log(changed);
}
saveBlueSquare();
```

**Effect**: The console prints `1`. Once `IS_PENDING` is 0, other apps can see the image.

### Change a row after it was deleted

```js
async function updateAfterDelete() {
  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'empty.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.delete(uri);
  try {
    await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  } catch (err) {
    if (err instanceof DOMException) console.log(err.name);
  }
}
updateAfterDelete();
```

**Result**: The console prints `NotAllowedError`: in the system's media store, a deleted row can't be changed.

## Corresponding Android API

`ContentResolver.update(Uri, ContentValues, String where, String[] selectionArgs)`, with `where` and `selectionArgs` always `null`. Java runs it on the calling thread and returns an `int`; here it runs in the background and returns a `Promise`. For how `values` is written, see [`insert()`](insert.md#corresponding-android-api).

## See also

- [`insert()`](insert.md): add a row
- [`MediaStore.MediaColumns`](../media-store/mediacolumns.md): the column names of the system's media store
- [Letting the user pick photos, saving images to the gallery](../../guides/photos.md)
- [`ContentResolver`](../content-resolver.md)
