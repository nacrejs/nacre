---
type: reference
native: android.provider.MediaStore.Images.Media
---

# `MediaStore.Images` static property

The **`MediaStore.Images`** static property gives the address of the image collection in the media store. The addresses are on its only member, `MediaStore.Images.Media`.

## Value

A frozen object with one member, `Media`. `MediaStore.Images.Media` is also a frozen object, with two members:

| Member | Type | Meaning |
| --- | --- | --- |
| `EXTERNAL_CONTENT_URI` | String | `'content://media/external/images/media'`: the image collection across all volumes taken together. To save a new file, use `getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)` instead |
| `getContentUri(volumeName)` | Function | The address of the image collection on one volume; see below |

- Readable: yes. Each read returns the same object.
- Writable: no. Assigning to `MediaStore.Images` throws `TypeError`; the objects are frozen, and assigning to their members also throws `TypeError`.
- It doesn't change while the App runs, and there is no change notification.
- This collection holds image files. When saving an image, write a directory starting with `'Pictures/'` in [`RELATIVE_PATH`](mediacolumns.md), such as `'Pictures/MyApp'`.

### `getContentUri()`

```
MediaStore.Images.Media.getContentUri(volumeName)
```

**`volumeName`**

The volume name, a string such as [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](volume_external_primary.md). It is converted as a string (`String()`); `null` and `undefined` count as the empty string.

It returns the address of the image collection on that volume: `'content://media/<volume name>/images/media'`. It only builds the address; it doesn't check whether the volume exists.

It throws `TypeError`:

- No argument passed: `Failed to execute 'getContentUri': 1 argument required, but only 0 present.`
- The volume name is the empty string: `Failed to execute 'getContentUri': the volume name is empty`

## Examples

```js
console.log(MediaStore.Images.Media.EXTERNAL_CONTENT_URI);
console.log(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY));
```

**Result**: The console prints `content://media/external/images/media` and `content://media/external_primary/images/media`.

## Corresponding Android API

`MediaStore.Images.Media.EXTERNAL_CONTENT_URI` and `MediaStore.Images.Media.getContentUri(String volumeName)`. Java gives a `Uri`; here it is a string. The column names Java has on `MediaStore.Images.Media` are read here from [`MediaStore.MediaColumns`](mediacolumns.md).

## See also

- [`insert()`](../content-resolver/insert.md): add an image to the image collection
- [Letting the user pick photos, saving images to the gallery](../../guides/photos.md)
- [`MediaStore`](../media-store.md)
