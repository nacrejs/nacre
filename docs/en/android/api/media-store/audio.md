---
type: reference
native: android.provider.MediaStore.Audio.Media
---

# `MediaStore.Audio` static property

The **`MediaStore.Audio`** static property gives the address of the audio collection in the media store. The addresses are on its only member, `MediaStore.Audio.Media`.

## Value

A frozen object with one member, `Media`. `MediaStore.Audio.Media` is also a frozen object, with two members:

| Member | Type | Meaning |
| --- | --- | --- |
| `EXTERNAL_CONTENT_URI` | String | `'content://media/external/audio/media'`: the audio collection across all volumes taken together. To save a new file, use `getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)` instead |
| `getContentUri(volumeName)` | Function | The address of the audio collection on one volume; see below |

- Readable: yes. Each read returns the same object.
- Writable: no. Assigning to `MediaStore.Audio` throws `TypeError`; the objects are frozen, and assigning to their members also throws `TypeError`.
- It doesn't change while the App runs, and there is no change notification.
- This collection holds audio files: music, recordings, ringtones.

### `getContentUri()`

```
MediaStore.Audio.Media.getContentUri(volumeName)
```

**`volumeName`**

The volume name, a string such as [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](volume_external_primary.md). It is converted as a string (`String()`); `null` and `undefined` count as the empty string.

It returns the address of the audio collection on that volume: `'content://media/<volume name>/audio/media'`. It only builds the address; it doesn't check whether the volume exists.

It throws `TypeError`:

- No argument passed: `Failed to execute 'getContentUri': 1 argument required, but only 0 present.`
- The volume name is the empty string: `Failed to execute 'getContentUri': the volume name is empty`

## Examples

```js
console.log(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI);
console.log(MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY));
```

**Result**: The console prints `content://media/external/audio/media` and `content://media/external_primary/audio/media`.

## Corresponding Android API

`MediaStore.Audio.Media.EXTERNAL_CONTENT_URI` and `MediaStore.Audio.Media.getContentUri(String volumeName)`. Java gives a `Uri`; here it is a string. The column names Java has on `MediaStore.Audio.Media` are read here from [`MediaStore.MediaColumns`](mediacolumns.md).

## See also

- [`MediaStore.Video`](video.md): the video collection
- [`insert()`](../content-resolver/insert.md): add a row to a collection
- [`MediaStore`](../media-store.md)
