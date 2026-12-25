---
type: reference
native: android.provider.MediaStore
status: partial
---

# `MediaStore`

**`MediaStore`** gives the addresses and column names of the system's media store. The system's media store records the photos, videos, audio and downloaded files on the phone that all apps share; gallery apps, the photo picker and file managers all read from it.

These files are in the phone's shared storage. Shared storage is the part of the phone's storage that every app can see, separate from each app's own storage (the one [`application.fileSystem`](file-system.md) manages). The media store is kept by the system, and the App works with it through [`application.contentResolver`](application/contentresolver.md):

- Each kind of file is a **collection** with a `content://` address. Images on the phone's built-in storage, for example, are the collection `content://media/external_primary/images/media`.
- Each file in a collection is a **row** with its own address. [`insert()`](content-resolver/insert.md) fulfills with the new row's address.
- Rows have **columns**: the file name, the MIME type, the directory it is in, whether it is still being written…. The column names are in [`MediaStore.MediaColumns`](media-store/mediacolumns.md).

Saving the App's own files to the media store (an image to the gallery, say) needs no permission: [`insert()`](content-resolver/insert.md) adds a row, [`write()`](content-resolver/write.md) writes the content, and [`update()`](content-resolver/update.md) changes columns. For how, see the guide [Letting the user pick photos, saving images to the gallery](../guides/photos.md).

Shared storage is divided into **storage volumes**: each piece of storage is one volume. The phone's built-in storage is the primary volume, named `'external_primary'`; an inserted memory card or USB drive is a volume of its own; `'external'` is the name for all volumes taken together. Collection addresses are per volume.

`MediaStore` only has static properties, all read-only; their values don't change while the App runs. The objects are all frozen.

**Inheritance**: no parent class.

## Constructor

It can't be created with `new`. `new MediaStore()` throws:

```
TypeError: Illegal constructor: MediaStore only has static members
```

Read static properties such as `MediaStore.VOLUME_EXTERNAL_PRIMARY` directly.

## Static properties

All read-only; assigning to them throws `TypeError`.

Storage volumes:

| Property | Description |
| --- | --- |
| [`MediaStore.VOLUME_EXTERNAL`](media-store/volume_external.md) <small>read-only</small> | `'external'`: all volumes taken together |
| [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](media-store/volume_external_primary.md) <small>read-only</small> | `'external_primary'`: the phone's built-in primary volume |

Collections:

| Property | Description |
| --- | --- |
| [`MediaStore.Images`](media-store/images.md) <small>read-only</small> | Images. The addresses are on `MediaStore.Images.Media` |
| [`MediaStore.Video`](media-store/video.md) <small>read-only</small> | Videos. The addresses are on `MediaStore.Video.Media` |
| [`MediaStore.Audio`](media-store/audio.md) <small>read-only</small> | Audio. The addresses are on `MediaStore.Audio.Media` |
| [`MediaStore.Downloads`](media-store/downloads.md) <small>read-only</small> | Files in the downloads directory |
| [`MediaStore.Files`](media-store/files.md) <small>read-only</small> | Files of every kind |

Column names:

| Property | Description |
| --- | --- |
| [`MediaStore.MediaColumns`](media-store/mediacolumns.md) <small>read-only</small> | The column names of rows: file name, MIME type, directory, whether it is still being written… |

## Collection addresses

`MediaStore.Images.Media`, `MediaStore.Video.Media`, `MediaStore.Audio.Media` and `MediaStore.Downloads` each have two members:

| Member | What it is |
| --- | --- |
| `EXTERNAL_CONTENT_URI` | This collection across all volumes taken together; equal to `getContentUri(MediaStore.VOLUME_EXTERNAL)` |
| `getContentUri(volumeName)` | This collection on one volume |

`MediaStore.Files` only has `getContentUri()`.

To save a new file, use the collection on the primary volume: `getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)`.

## Examples

### Look at the addresses and column names

Starting from a blank App, print the address of the image collection and a column name to the console.

```js
console.log(MediaStore.Images.Media.EXTERNAL_CONTENT_URI);
console.log(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY));
console.log(MediaStore.MediaColumns.DISPLAY_NAME);
```

**Result**

- The first line is `content://media/external/images/media`.
- The second line is `content://media/external_primary/images/media`.
- The third line is `_display_name`: a column name is a string, used as the key when writing a column's value.

### Save an image to the gallery

```js
async function saveImage() {
  const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
  bitmap.eraseColor('#ff9800');
  const png = await bitmap.compress({ format: 'png' });

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'orange.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.RELATIVE_PATH]: 'Pictures/MyApp',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.write(uri, png);
  await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  console.log('Saved', uri);
}
saveImage();
```

**Effect**: The console prints `Saved` and the new image's address. An orange 64 × 64 pixel square is saved to the `Pictures/MyApp` directory of shared storage.

## Corresponding Android API

The static members of `android.provider.MediaStore`, with the same names. Where they differ:

| Java | JS |
| --- | --- |
| `MediaStore.Images.Media.EXTERNAL_CONTENT_URI`, a `Uri` | `MediaStore.Images.Media.EXTERNAL_CONTENT_URI`, a string |
| `MediaStore.Images.Media.getContentUri(volumeName)`, returns a `Uri` | `MediaStore.Images.Media.getContentUri(volumeName)`, returns a string |
| Column names on a collection, such as `MediaStore.Images.Media.DISPLAY_NAME` | `MediaStore.MediaColumns.DISPLAY_NAME`: all column names are read from `MediaStore.MediaColumns` |

## See also

- [Letting the user pick photos, saving images to the gallery](../guides/photos.md)
- [`ContentResolver`](content-resolver.md): add, change and delete rows, and read and write content, with these addresses and column names
- [`pickVisualMedia()`](activity/pickvisualmedia.md): let the user pick photos and videos from the media store
- [`FileSystem`](file-system.md): the App's own storage
