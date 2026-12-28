---
type: reference
native: "android.content.ContentResolver#getType"
---

# `ContentResolver`: `getType()` method

The **`getType()`** method returns the MIME type of the content at an address, such as `'image/gif'`. It only asks for the type; it doesn't read the content.

## Syntax

```
getType(uri)
```

### Parameters

**`uri`**

The address, a string, such as `'content://…'`. It is converted as a string (`String()`) first.

### Return value

A string or `null`.

- The app that keeps the content gave a type: that type, such as `'image/png'`.
- The app that keeps the content didn't give one: `null`.
- An address that is not `content://`, such as `'https://example.com/a.png'`: `null`.

It returns right away, not a `Promise`.

### Exceptions

**`TypeError`**

No argument passed: `Failed to execute 'getType' on 'ContentResolver': 1 argument required, but only 0 present.`

## Description

The `type` of the `Blob` that [`read()`](read.md) gives is the result of `getType()`, or the empty string when there is no type. When you only want to decide by type whether to read something or how to handle it, call `getType()` first; there's no need to read the content.

## Examples

### An address that is not `content://`

```js
console.log(application.contentResolver.getType('https://example.com/a.png'));
```

**Result**: The console prints `null`.

### Handle only the images received

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  if ('receiveContentMimeTypes' in View.prototype) {
    field.receiveContentMimeTypes = ['image/*'];
    field.addEventListener('receivecontent', (ev) => {
      for (const item of ev.clip.items) {
        if (item.uri === null) continue;
        console.log(item.uri, application.contentResolver.getType(item.uri));
      }
    });
  }
  e.activity.setContentView(field);
});
```

**Effect**: After the text field is put in an activity, when the keyboard sends a GIF, the console prints its address and `image/gif`.

## Corresponding Android API

`ContentResolver.getType(Uri)`. Java takes a `Uri` object; here it takes a string.

## See also

- [`read()`](read.md): read the content
- [`ContentResolver`](../content-resolver.md)
