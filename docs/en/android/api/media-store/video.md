---
type: reference
native: android.provider.MediaStore.Video.Media
---

# `MediaStore.Video` static property

The **`MediaStore.Video`** static property gives the address of the video collection in the media store. The addresses are on its only member, `MediaStore.Video.Media`.

## Value

A frozen object with one member, `Media`. `MediaStore.Video.Media` is also a frozen object, with two members:

| Member | Type | Meaning |
| --- | --- | --- |
| `EXTERNAL_CONTENT_URI` | String | `'content://media/external/video/media'`: the video collection across all volumes taken together. To save a new file, use `getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)` instead |
| `getContentUri(volumeName)` | Function | The address of the video collection on one volume; see below |

- Readable: yes. Each read returns the same object.
- Writable: no. Assigning to `MediaStore.Video` throws `TypeError`; the objects are frozen, and assigning to their members also throws `TypeError`.
- It doesn't change while the App runs, and there is no change notification.
- This collection holds video files.

### `getContentUri()`

```
MediaStore.Video.Media.getContentUri(volumeName)
```

**`volumeName`**

The volume name, a string such as [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](volume_external_primary.md). It is converted as a string (`String()`); `null` and `undefined` count as the empty string.

It returns the address of the video collection on that volume: `'content://media/<volume name>/video/media'`. It only builds the address; it doesn't check whether the volume exists.

It throws `TypeError`:

- No argument passed: `Failed to execute 'getContentUri': 1 argument required, but only 0 present.`
- The volume name is the empty string: `Failed to execute 'getContentUri': the volume name is empty`

## Examples

```js
console.log(MediaStore.Video.Media.EXTERNAL_CONTENT_URI);
console.log(MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY));
```

**Result**: The console prints `content://media/external/video/media` and `content://media/external_primary/video/media`.

## Corresponding Android API

`MediaStore.Video.Media.EXTERNAL_CONTENT_URI` and `MediaStore.Video.Media.getContentUri(String volumeName)`. Java gives a `Uri`; here it is a string. The column names Java has on `MediaStore.Video.Media` are read here from [`MediaStore.MediaColumns`](mediacolumns.md).

## See also

- [`MediaStore.Images`](images.md): the image collection
- [`insert()`](../content-resolver/insert.md): add a row to a collection
- [`MediaStore`](../media-store.md)
