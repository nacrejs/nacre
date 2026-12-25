---
type: reference
native: "android.content.ContentResolver#getPersistedUriPermissions"
---

# `ContentResolver`: `persistedUriPermissions` property

The **`persistedUriPermissions`** read-only property lists the grants this App keeps with [`takePersistableUriPermission()`](takepersistableuripermission.md).

## Value

A frozen array; each item is a frozen object:

| Field | Type | Meaning |
| --- | --- | --- |
| `uri` | String | The address of the grant |
| `isReadPermission` | Boolean | The grant to read is kept |
| `isWritePermission` | Boolean | The grant to write is kept |
| `persistedTime` | Number | When it was kept, in milliseconds since January 1, 1970 (UTC) |

- Readable: yes. Each read asks the system and gives a new array.
- Writable: no. Assigning to it throws `TypeError`; the array and each item are frozen.
- An empty array `[]` when no grant is kept.
- Only this App changes it: calling `takePersistableUriPermission()` adds an item, and calling [`releasePersistableUriPermission()`](releasepersistableuripermission.md) removes one. So there is no change event; read it again after a change to get the new list.

## Examples

### See which grants are kept

```js
for (const p of application.contentResolver.persistedUriPermissions) {
  console.log(p.uri, p.isReadPermission, p.isWritePermission, new Date(p.persistedTime).toISOString());
}
```

**Result**: One line per kept grant: the address, whether it can be read, whether it can be written, and when it was kept. Nothing is printed when there are none.

### Read only while the grant is still there

```js
async function readAvatar() {
  const uri = application.storage.get('avatar');
  if (typeof uri !== 'string') return null;
  const kept = application.contentResolver.persistedUriPermissions.some((p) => p.uri === uri && p.isReadPermission);
  if (!kept) return null;
  return application.contentResolver.read(uri);
}
readAvatar().then((blob) => console.log(blob === null ? 'No avatar' : blob.size));
```

**Effect**: when an avatar address was saved and its read grant is kept, it prints the avatar's size in bytes; otherwise it prints `No avatar`.

## Corresponding Android API

`ContentResolver.getPersistedUriPermissions()`, which returns a `List<UriPermission>`. Here it is an array of frozen plain objects: `getUri()`, `isReadPermission()`, `isWritePermission()` and `getPersistedTime()` become the fields `uri`, `isReadPermission`, `isWritePermission` and `persistedTime`, and the address is a string.

## See also

- [`takePersistableUriPermission()`](takepersistableuripermission.md): keep a grant
- [`releasePersistableUriPermission()`](releasepersistableuripermission.md): give a grant back
- [`ContentResolver`](../content-resolver.md)
