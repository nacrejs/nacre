---
type: reference
native: "android.content.ContentResolver#takePersistableUriPermission"
---

# `ContentResolver`: `takePersistableUriPermission()` method

The **`takePersistableUriPermission()`** method keeps a grant the system gave this App to read or write an address, so the App can still use the address after its process ends and it is opened again.

When the user picks a photo in the photo picker, the App gets a grant to read that photo. By default the grant lasts only until the App's process ends; when the App needs to read the photo again the next time it is opened (as an avatar, say), call this method once it has the address.

## Syntax

```
takePersistableUriPermission(uri)
takePersistableUriPermission(uri, options)
```

### Parameters

**`uri`**

The address whose grant to keep, a string, such as an address [`pickVisualMedia()`](../activity/pickvisualmedia.md) fulfilled with. It is converted as a string (`String()`) first.

**`options`** <small>optional</small>

An object saying which grants to keep. When it is not passed, or is `null` or `undefined`, its members take their defaults.

**`options.read`** <small>optional</small>

Whether to keep the grant to read, a boolean converted with `Boolean()`. Defaults to `true`.

**`options.write`** <small>optional</small>

Whether to keep the grant to write, a boolean converted with `Boolean()`. Defaults to `false`.

`read` and `write` can't both be `false`.

### Return value

None (`undefined`). It completes on the spot; it doesn't return a `Promise`.

### Exceptions

**`TypeError`**

- No argument passed: `Failed to execute 'takePersistableUriPermission' on 'ContentResolver': 1 argument required, but only 0 present.`
- `options` is not an object: `Failed to execute 'takePersistableUriPermission' on 'ContentResolver': options must be an object, got true` (after `got` comes the value passed)
- `read` and `write` are both `false`: `Failed to execute 'takePersistableUriPermission' on 'ContentResolver': read or write must be true`

**`DOMException`**

- There is no grant that can be kept, `NotAllowedError`: `takePersistableUriPermission: this App may not do this: <address>`. `cause` is an `Error` whose `cause.name` is `'SecurityException'`. Files the App saved to the media store itself are like this: the App can already read and write them, they are not a grant from someone else, and there is nothing to keep.
- Another reason, `OperationError`: `takePersistableUriPermission: the provider refused: <address>`.

## Description

- Kept grants are in [`persistedUriPermissions`](persisteduripermissions.md). When one is no longer needed, give it back with [`releasePersistableUriPermission()`](releasepersistableuripermission.md).
- A kept grant stays after the App's process ends and after the phone restarts, until it is given back or the App is uninstalled.
- The read grant of an address from the photo picker can be kept.

## Examples

### Remember the avatar the user picked

```js
const activity = application.activities[0];
if (activity !== undefined) {
  activity.pickVisualMedia({ mediaType: 'imageOnly' }).then((uris) => {
    const uri = uris[0];
    if (uri === undefined) return;
    application.contentResolver.takePersistableUriPermission(uri);
    application.storage.set('avatar', uri);
    console.log(application.contentResolver.persistedUriPermissions.length);
  });
}
```

**Effect**: after the user picks a photo, the console prints `1` (when no other grant was kept before). The address is saved in [`application.storage`](../shared-preferences.md); the next time the App is opened it reads it back and can still read the photo with `read()`.

### An image the App saved has no grant to keep

```js
async function keepOwnImage() {
  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'mine.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  try {
    resolver.takePersistableUriPermission(uri);
  } catch (err) {
    if (err instanceof DOMException) console.log(err.name);
  }
  await resolver.delete(uri);
}
keepOwnImage();
```

**Result**: The console prints `NotAllowedError`.

## Corresponding Android API

`ContentResolver.takePersistableUriPermission(Uri, int modeFlags)`. Java's `modeFlags` is a combination of `Intent.FLAG_GRANT_READ_URI_PERMISSION` and `Intent.FLAG_GRANT_WRITE_URI_PERMISSION`; here it is `{ read, write }`, and without it only the read grant is kept. The `SecurityException` Java throws corresponds to `NotAllowedError`.

## See also

- [`releasePersistableUriPermission()`](releasepersistableuripermission.md): give a kept grant back
- [`persistedUriPermissions`](persisteduripermissions.md): which grants are kept
- [`pickVisualMedia()`](../activity/pickvisualmedia.md): let the user pick photos and get their addresses
- [Letting the user pick photos, saving images to the gallery](../../guides/photos.md)
- [`ContentResolver`](../content-resolver.md)
