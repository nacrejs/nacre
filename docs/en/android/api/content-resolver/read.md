---
type: reference
native: "android.content.ContentResolver#openInputStream"
---

# `ContentResolver`: `read()` method

The **`read()`** method reads all the content at an address in the background, giving a [`Blob`](../blob.md).

## Syntax

```
read(uri)
```

### Parameters

**`uri`**

The address, a string. It is converted as a string (`String()`) first. Three kinds of address can be read: `content://…`, `android.resource://…` and `file://…`; see [Which addresses can be read](../content-resolver.md#which-addresses-can-be-read).

### Return value

A `Promise<Blob>` that fulfills with all the content at the address.

- Reading happens on a background thread; the interface keeps responding meanwhile.
- The whole content is read into memory at once; there is no reading in parts.
- The `type` of the `Blob` is the result of [`getType()`](gettype.md), or the empty string when there is no type.
- Several reads started at the same time each go on their own; the order they finish in isn't necessarily the order they were called in.

When the content can't be read, the `Promise` is rejected with a [`DOMException`](../dom-exception.md). Use `name` to tell what went wrong:

| `name` | When | `message` |
| --- | --- | --- |
| `'NotFoundError'` | There is nothing at the address: no app is behind the address, that app doesn't give content for the address, or the file doesn't exist | `read: there is nothing at this address: <address>` |
| `'NotAllowedError'` | The app that keeps the content doesn't let this app read it | `read: this App may not read it: <address>` |
| `'NotReadableError'` | It couldn't be read for some other reason | `read: it could not be read: <address>` |

`cause` is an `Error`: `cause.name` is the class name of the exception Java threw, `'FileNotFoundException'` for `NotFoundError` and `'SecurityException'` for `NotAllowedError`; `cause.message` is Java's description.

When the content is too large and there isn't enough memory, it is rejected with `RangeError`: `out of memory: …`.

### Exceptions

It doesn't throw on the spot. When no argument is passed, the `Promise` is rejected with `TypeError`: `Failed to execute 'read' on 'ContentResolver': 1 argument required, but only 0 present.`

## Examples

### Read an icon that comes with the system

```js
async function readIcon() {
  const blob = await application.contentResolver.read('android.resource://android/drawable/ic_menu_add');
  console.log(blob.size > 0);
}
readIcon();
```

**Result**: The console prints `true`.

### Tell why the content couldn't be read

```js
async function readMissing() {
  try {
    await application.contentResolver.read('content://com.example.nothing/1');
  } catch (err) {
    if (err instanceof DOMException) {
      console.log(err.name, err.cause instanceof Error ? err.cause.name : '');
    }
  }
}
readMissing();
```

**Result**: The console prints `NotFoundError FileNotFoundException`: no app on the phone keeps content under `content://com.example.nothing/`.

## Corresponding Android API

`ContentResolver.openInputStream(Uri)`, then reading the stream to the end. Java opens it on the calling thread and gives an `InputStream` you have to read to the end and close yourself; here it is read to the end in the background, giving a `Blob`. The `FileNotFoundException` Java throws corresponds to `NotFoundError`, and `SecurityException` to `NotAllowedError`.

## See also

- [`getType()`](gettype.md): ask only for the type, without reading the content
- [`Blob`](../blob.md): the content that was read
- [`AImageDecoder`](../a-image-decoder.md): decode an image that was read
- [`ContentResolver`](../content-resolver.md)
