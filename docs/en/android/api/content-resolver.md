---
type: reference
native: android.content.ContentResolver
status: partial
---

# `ContentResolver`

**`ContentResolver`** represents the entry point for reading and writing content by address: give it an address such as `content://…`, and it tells you what type of content is there and reads the content out; it can also add rows to a collection, change and delete rows, and write a row's content, such as saving an image to the system's media store.

On Android, images and files that apps hand to each other are usually not a file path but an address starting with `content://`. The content is kept by another app (or the system), and only that app knows where the content is; it also decides whether this app may read it. Images sent by the keyboard, files dragged in, some content on the clipboard, and photos the user picks in the photo picker all arrive as such addresses: the `clip` of a [`ReceiveContentEvent`](receive-content-event.md), the items of a [`ClipData`](clip-data.md) whose `uri` is not `null`, and the array [`pickVisualMedia()`](activity/pickvisualmedia.md) fulfills with. To get the content itself, read it with `ContentResolver`.

There is one `ContentResolver` for the whole app, available from [`application.contentResolver`](application/contentresolver.md). It exists on every Android version, doesn't depend on an activity, and can be used at the top level of `main.js`.

**Inheritance**: `ContentResolver` doesn't inherit from any class.

## Constructor

It can't be created with `new`: `new ContentResolver()` throws `TypeError` with the message `Illegal constructor: ContentResolver is created by the system, not by new`. The only instance comes from [`application.contentResolver`](application/contentresolver.md), and every read returns the same object.

## Instance properties

| Property | Description |
| --- | --- |
| [`persistedUriPermissions`](content-resolver/persisteduripermissions.md) <small>read-only</small> | The grants this App keeps |

## Instance methods

Reading:

| Method | Description |
| --- | --- |
| [`getType()`](content-resolver/gettype.md) | The MIME type of the content at an address, without reading the content |
| [`read()`](content-resolver/read.md) | Reads all the content at an address in the background, giving a [`Blob`](blob.md) |

Adding, changing and deleting rows, and writing content:

| Method | Description |
| --- | --- |
| [`insert()`](content-resolver/insert.md) | Adds a row to a collection in the background, giving the new row's address |
| [`update()`](content-resolver/update.md) | Changes a row's columns in the background |
| [`delete()`](content-resolver/delete.md) | Deletes a row in the background |
| [`write()`](content-resolver/write.md) | Writes a run of bytes as the content at an address in the background |

Keeping grants:

| Method | Description |
| --- | --- |
| [`takePersistableUriPermission()`](content-resolver/takepersistableuripermission.md) | Keeps a grant to read or write an address, so it still works the next time the App is opened |
| [`releasePersistableUriPermission()`](content-resolver/releasepersistableuripermission.md) | Gives a kept grant back |

## Which addresses can be read

| Address | What it is |
| --- | --- |
| `content://…` | Content kept by another app or by the system |
| `android.resource://…` | A resource in some app's installation package; for example, `android.resource://android/drawable/ic_menu_add` is an icon that comes with the system |
| `file://…` | A file path |

Read addresses on the network (`https://…`) with [`fetch()`](fetch.md). Read the app's own files with [`application.fileSystem`](file-system.md).

Whether a `content://` address can be read is decided by the app that keeps the content. When it doesn't allow it, the `Promise` returned by `read()` is rejected with `NotAllowedError`. When the keyboard sends an image, the permission to read it comes to this app together with the content; call `read()` inside the [`receivecontent`](view/receivecontent-event.md) listener. Addresses from the photo picker can be read until the App's process ends; to read them again after the App is next opened, keep the grant with [`takePersistableUriPermission()`](content-resolver/takepersistableuripermission.md).

## Collections and rows

The app that keeps content organizes it into collections and rows. In the system's media store, for example, images are one collection and each image is a row in it. A collection has a `content://` address; each row has its own address too, which is what [`insert()`](content-resolver/insert.md) fulfills with. Rows have columns, such as the file name, the MIME type and the directory it is in; a row's content is the bytes of the file itself.

| To do this | Use | Address |
| --- | --- | --- |
| Add a row | [`insert()`](content-resolver/insert.md) | The collection's address |
| Change a row's columns | [`update()`](content-resolver/update.md) | The row's address |
| Write a row's content | [`write()`](content-resolver/write.md) | The row's address |
| Read a row's content | [`read()`](content-resolver/read.md) | The row's address |
| Delete a row | [`delete()`](content-resolver/delete.md) | The row's address |

Whether rows can be added, changed or deleted is decided by the app that keeps the content. The system's media store lets every app save files to it without asking for a permission, and change and delete the files it saved. The media store's collection addresses and column names are in [`MediaStore`](media-store.md).

## Examples

### Read an icon that comes with the system

Starting from a blank app, read an icon out of the system's installation package.

```js
async function readIcon() {
  const blob = await application.contentResolver.read('android.resource://android/drawable/ic_menu_add');
  console.log(blob instanceof Blob, blob.size > 0);
}
readIcon();
```

**Result**: The console prints `true true`.

### Show an image sent by the keyboard

A text field takes images; when the keyboard sends an image, it is shown below the text field.

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const field = new EditText();
  const preview = new ImageView();
  root.addView(field);
  root.addView(preview);
  e.activity.contentView = root;

  if (!('receiveContentMimeTypes' in View.prototype)) return;
  field.receiveContentMimeTypes = ['image/*'];
  field.addEventListener('receivecontent', (ev) => {
    const item = ev.clip.items[0];
    if (ev.source !== 'inputMethod' || item.uri === null) return;
    ev.remaining = null;
    application.contentResolver.read(item.uri)
      .then((blob) => AImageDecoder.decodeBitmap(blob))
      .then((bitmap) => {
        preview.drawable = new BitmapDrawable(bitmap);
      })
      .catch((err) => console.log('Could not read the image', err.name));
  });
});
```

**Effect**: On Android 12 and later, when the user picks an image or GIF in the keyboard and sends it, the image appears below the text field, and no text is inserted in the text field; a GIF shows only its first frame.

### Save an image to the gallery

Saving a file takes three steps: `insert()` a row whose `IS_PENDING` is 1, `write()` the content, then `update()` `IS_PENDING` to 0. While `IS_PENDING` is 1, other apps can't see the file.

```js
async function saveImage() {
  const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
  bitmap.eraseColor('#ff0000');
  const png = await bitmap.compress({ format: 'png' });

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'red-square.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.RELATIVE_PATH]: 'Pictures/MyApp',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.write(uri, png);
  await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  console.log(uri, resolver.getType(uri));
}
saveImage();
```

**Effect**: The console prints the new image's address and `image/png`. A red 64 × 64 pixel square is saved to the `Pictures/MyApp` directory of shared storage.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `context.getContentResolver()` | `application.contentResolver` |
| `resolver.getType(uri)` | `resolver.getType('content://…')` |
| `resolver.openInputStream(uri)`, then reading to the end | `await resolver.read('content://…')` |
| `resolver.insert(uri, values)` | `await resolver.insert('content://…', { … })` |
| `resolver.update(uri, values, null, null)` | `await resolver.update('content://…', { … })` |
| `resolver.delete(uri, null, null)` | `await resolver.delete('content://…')` |
| `resolver.openOutputStream(uri, "wt")`, writing and closing it | `await resolver.write('content://…', data)` |
| `resolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)` | `resolver.takePersistableUriPermission('content://…')` |
| `resolver.releasePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)` | `resolver.releasePersistableUriPermission('content://…')` |
| `resolver.getPersistedUriPermissions()` | `resolver.persistedUriPermissions` |

Java's addresses are `Uri` objects; here they are strings. Java's `openInputStream()` opens on the calling thread and gives a stream you have to read to the end and close yourself; here it is read to the end in the background, giving a `Blob`. `insert()`, `update()`, `delete()` and `write()` also run in the background and return a `Promise`; `ContentValues` becomes a plain object.

## See also

- [`receivecontent`](view/receivecontent-event.md): images sent by the keyboard, and content pasted or dropped in, arrive here
- [`ClipData`](clip-data.md): the `uri` in `items` is an address to read with it
- [`AImageDecoder`](a-image-decoder.md): decode the `Blob` that was read into an image
- [`FileSystem`](file-system.md): read and write the app's own files
- [`MediaStore`](media-store.md): the system media store's collection addresses and column names
- [`pickVisualMedia()`](activity/pickvisualmedia.md): let the user pick photos and videos and get their addresses
- [Letting the user pick photos, saving images to the gallery](../guides/photos.md)
