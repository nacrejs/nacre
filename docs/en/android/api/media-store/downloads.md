---
type: reference
native: android.provider.MediaStore.Downloads
---

# `MediaStore.Downloads` static property

The **`MediaStore.Downloads`** static property gives the address of the downloads collection in the media store: the files in shared storage's downloads directory, of any type, such as PDFs and archives.

## Value

A frozen object with two members:

| Member | Type | Meaning |
| --- | --- | --- |
| `EXTERNAL_CONTENT_URI` | String | `'content://media/external/downloads'`: the downloads collection across all volumes taken together. To save a new file, use `getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)` instead |
| `getContentUri(volumeName)` | Function | The address of the downloads collection on one volume; see below |

- Readable: yes. Each read returns the same object.
- Writable: no. Assigning to `MediaStore.Downloads` throws `TypeError`; the object is frozen, and assigning to its members also throws `TypeError`.
- It doesn't change while the App runs, and there is no change notification.
- Unlike images, video and audio, the members are directly on `MediaStore.Downloads`, with no `Media` in between.

### `getContentUri()`

```
MediaStore.Downloads.getContentUri(volumeName)
```

**`volumeName`**

The volume name, a string such as [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](volume_external_primary.md). It is converted as a string (`String()`); `null` and `undefined` count as the empty string.

It returns the address of the downloads collection on that volume: `'content://media/<volume name>/downloads'`. It only builds the address; it doesn't check whether the volume exists.

It throws `TypeError`:

- No argument passed: `Failed to execute 'getContentUri': 1 argument required, but only 0 present.`
- The volume name is the empty string: `Failed to execute 'getContentUri': the volume name is empty`

## Examples

```js
console.log(MediaStore.Downloads.EXTERNAL_CONTENT_URI);
console.log(MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY));
```

**Result**: The console prints `content://media/external/downloads` and `content://media/external_primary/downloads`.

## Corresponding Android API

`MediaStore.Downloads.EXTERNAL_CONTENT_URI` and `MediaStore.Downloads.getContentUri(String volumeName)`. Java gives a `Uri`; here it is a string. The column names Java has on `MediaStore.Downloads` are read here from [`MediaStore.MediaColumns`](mediacolumns.md).

## See also

- [`MediaStore.Files`](files.md): files of every kind
- [`insert()`](../content-resolver/insert.md): add a row to a collection
- [`MediaStore`](../media-store.md)
