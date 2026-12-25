---
type: reference
native: android.provider.MediaStore.MediaColumns
---

# `MediaStore.MediaColumns` static property

The **`MediaStore.MediaColumns`** static property holds the column names of rows in the media store. Each file in the media store is a row, and the columns are the row's pieces of information: the file name, the MIME type, the directory it is in, its size…. [`insert()`](../content-resolver/insert.md) and [`update()`](../content-resolver/update.md) use column names as keys when writing values.

## Value

A frozen object: each key is a constant name and each value is a column name string. For example, `MediaStore.MediaColumns.DISPLAY_NAME` is `'_display_name'`, `MIME_TYPE` is `'mime_type'`, `RELATIVE_PATH` is `'relative_path'` and `IS_PENDING` is `'is_pending'`. Use the constants when writing values rather than writing column name strings yourself.

- Readable: yes. Each read returns the same object.
- Writable: no. Assigning to `MediaStore.MediaColumns` throws `TypeError`; the object is frozen, and assigning to its members also throws `TypeError`.
- It doesn't change while the App runs, and there is no change notification.
- `INFERRED_DATE` and `OEM_METADATA` are columns from Android 16 on. On older systems they are not in the object: `'INFERRED_DATE' in MediaStore.MediaColumns` is `false`, and reading it gives `undefined`.

### Columns to write when saving a file

When saving a file, these four columns are usually written:

| Constant | Value type | What to write |
| --- | --- | --- |
| `DISPLAY_NAME` | String | The file name with its extension, such as `'receipt.png'` |
| `MIME_TYPE` | String | The file's MIME type, such as `'image/png'` |
| `RELATIVE_PATH` | String | Which directory of shared storage it goes in, such as `'Pictures/MyApp'`. The first part is the directory the collection requires; for images it is `Pictures` |
| `IS_PENDING` | Integer | `1`: the file is being written and other apps can't see it. Change it to `0` once written, and other apps can see it |

Columns that describe the file's content, such as `SIZE`, `WIDTH`, `HEIGHT` and `DURATION`, are filled in by the system after it reads the file; there is no need to write them.

### All columns

| Constant | Meaning |
| --- | --- |
| `ALBUM` | The album name |
| `ALBUM_ARTIST` | The album's artist |
| `ARTIST` | The artist |
| `AUTHOR` | The author |
| `BITRATE` | The bit rate, in bits per second |
| `BUCKET_DISPLAY_NAME` | The name of the directory it is in; gallery apps use it as the album name |
| `BUCKET_ID` | The ID of the directory it is in |
| `CAPTURE_FRAMERATE` | The frame rate when it was captured, in frames per second |
| `CD_TRACK_NUMBER` | Its track number on the CD |
| `COMPILATION` | The compilation |
| `COMPOSER` | The composer |
| `DATE_ADDED` | When it was added to the media store, in seconds since January 1, 1970 (UTC) |
| `DATE_EXPIRES` | When it expires, in seconds since January 1, 1970 (UTC). A file still being written, or in the trash, is deleted by the system once it expires |
| `DATE_MODIFIED` | When it was last modified, in seconds since January 1, 1970 (UTC) |
| `DATE_TAKEN` | When it was taken, in milliseconds since January 1, 1970 (UTC) |
| `DISC_NUMBER` | Which disc it is on |
| `DISPLAY_NAME` | The file name |
| `DOCUMENT_ID` | The document ID in the file's XMP metadata |
| `DURATION` | The duration, in milliseconds |
| `GENERATION_ADDED` | The media store's generation when it was added. The generation goes up by one each time the media store changes |
| `GENERATION_MODIFIED` | The media store's generation when it was last modified |
| `GENRE` | The genre |
| `HEIGHT` | The height, in pixels |
| `INFERRED_DATE` | The file's date as inferred by the system. From Android 16 |
| `INSTANCE_ID` | The instance ID in the file's XMP metadata |
| `IS_DOWNLOAD` | Whether it is in the downloads directory |
| `IS_DRM` | Whether it has copy protection (DRM) |
| `IS_FAVORITE` | Whether the user marked it as a favorite |
| `IS_PENDING` | Whether it is still being written: `1` yes, `0` no |
| `IS_TRASHED` | Whether it is in the trash |
| `MIME_TYPE` | The MIME type |
| `NUM_TRACKS` | How many tracks there are |
| `OEM_METADATA` | Metadata written by the phone's maker. From Android 16 |
| `ORIENTATION` | How far it is rotated, in degrees clockwise: 0, 90, 180 or 270 |
| `ORIGINAL_DOCUMENT_ID` | The original document ID in the file's XMP metadata |
| `OWNER_PACKAGE_NAME` | The package name of the app that saved the file |
| `RELATIVE_PATH` | The directory within the storage volume |
| `RESOLUTION` | The resolution, as text |
| `SIZE` | The size, in bytes |
| `TITLE` | The title |
| `VOLUME_NAME` | Which storage volume it is on |
| `WIDTH` | The width, in pixels |
| `WRITER` | The writer |
| `XMP` | The file's XMP metadata, a run of bytes |
| `YEAR` | The year |

## Examples

```js
const columns = MediaStore.MediaColumns;
console.log(columns.DISPLAY_NAME, columns.IS_PENDING);
console.log(columns.INFERRED_DATE ?? 'Not on this phone');
```

**Result**: The first line prints `_display_name is_pending`. The second line prints the column name on Android 16 and later, and `Not on this phone` on older systems.

## Corresponding Android API

The constants of `MediaStore.MediaColumns`, with the same names and values. In Java the column names are also on collections such as `MediaStore.Images.Media`; here they are only on `MediaStore.MediaColumns`.

## See also

- [`insert()`](../content-resolver/insert.md): write a new row's values by column name
- [`update()`](../content-resolver/update.md): change a row's values
- [Letting the user pick photos, saving images to the gallery](../../guides/photos.md)
- [`MediaStore`](../media-store.md)
