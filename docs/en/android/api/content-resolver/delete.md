---
type: reference
native: "android.content.ContentResolver#delete"
---

# `ContentResolver`: `delete()` method

The **`delete()`** method deletes a row in the background and fulfills with how many rows were deleted. It deletes the row together with its content: deleting a row of the system's media store removes that file too.

## Syntax

```
delete(uri)
```

### Parameters

**`uri`**

The address of the row to delete, a string, usually the one [`insert()`](insert.md) fulfilled with. It is converted as a string (`String()`) first.

There is no filter here: given a row's address, it deletes that one row. Given a whole collection's address, which rows are deleted is decided by the app that keeps the content; only give a row's address.

### Return value

A `Promise<number>` that fulfills with how many rows were deleted.

- One row deleted: `1`. After that, [`read()`](read.md) on this address rejects with `NotFoundError`, and [`update()`](update.md) rejects with `NotAllowedError`.

Together with `insert()`, `update()` and `write()`, it runs in the background one after another, in the order called; the interface keeps responding meanwhile.

When the row can't be deleted, the `Promise` is rejected with a [`DOMException`](../dom-exception.md):

| `name` | When | `message` |
| --- | --- | --- |
| `'NotAllowedError'` | The app that keeps the content doesn't let this App delete it, such as deleting a file another app saved to the media store | `delete: this App may not do this: <address>` |
| `'NotFoundError'` | The app that keeps the content says there is nothing at this address | `delete: there is nothing at this address: <address>` |
| `'OperationError'` | Another reason, such as no app being behind the address | `delete: the provider refused: <address>` |

`cause` is an `Error`: `cause.name` is the class name of the exception Java threw, and `cause.message` is Java's description.

### Exceptions

It doesn't throw on the spot. When no argument is passed, the `Promise` is rejected with `TypeError`: `Failed to execute 'delete' on 'ContentResolver': 1 argument required, but only 0 present.`

## Description

Deleting the App's own files from the system's media store needs no permission and shows no dialog.

## Examples

### Delete an image the App saved

```js
async function saveThenDelete() {
  const bitmap = Bitmap.createBitmap({ width: 8, height: 8 });
  const png = await bitmap.compress({ format: 'png' });

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'temporary.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.write(uri, png);
  console.log(await resolver.delete(uri));
  try {
    await resolver.read(uri);
  } catch (err) {
    if (err instanceof DOMException) console.log(err.name);
  }
}
saveThenDelete();
```

**Result**: The console prints `1`, then `NotFoundError`.

## Corresponding Android API

`ContentResolver.delete(Uri, String where, String[] selectionArgs)`, with `where` and `selectionArgs` always `null`. Java runs it on the calling thread and returns an `int`; here it runs in the background and returns a `Promise`. The `SecurityException` Java throws corresponds to `NotAllowedError`.

## See also

- [`insert()`](insert.md): add a row
- [Letting the user pick photos, saving images to the gallery](../../guides/photos.md)
- [`ContentResolver`](../content-resolver.md)
