---
type: reference
native: NSTemporaryDirectory()
---

# `FileSystem`: `temporary` property

The **`temporary`** property is the absolute path of the directory for temporary files you no longer need once you're done with them.

## Value

A string. It starts with `/`, does not end with `/`, and differs from the other three directories.

- Read-only. Assigning to it throws `TypeError`.
- It does not change while the app is running, so there is no change notification.
- Whether the system deletes files in it: it may delete them at any time.
- Whether it is backed up: no.

## Examples

```js
const fs = application.fileSystem;
console.log(fs.temporary !== fs.caches);
```

**Result**: Logs `true`.

## Corresponding iOS API

`NSTemporaryDirectory()`.

## See also

- [Choosing a directory](../../guides/files.md#which-directory-to-choose)
