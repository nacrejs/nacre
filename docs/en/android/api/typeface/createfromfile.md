---
type: reference
native: "android.graphics.Typeface#createFromFile"
---

# `Typeface.createFromFile()` static method

The **`Typeface.createFromFile()`** static method reads a font file on the phone and returns its [`Typeface`](../typeface.md). Use it for fonts the app only gets while running, such as a font downloaded from the network and saved in one of the [`application.fileSystem`](../file-system.md) directories.

## Syntax

```
Typeface.createFromFile(path)
```

### Parameters

**`path`**

A string, the absolute path of the font file, starting with `/`, built from the directory properties of `application.fileSystem`; see [Paths](../file-system.md#paths). The file is a TrueType (`.ttf`) or OpenType (`.otf`) font. A value of any other type is converted to a string with `String()`; `null` and `undefined` give the empty string.

### Return value

A `Typeface`. The method is synchronous: it returns the typeface directly, not a `Promise`.

### Exceptions

**`TypeError`**

- No argument passed: `Failed to execute 'createFromFile' on 'Typeface': 1 argument required, but only 0 present.`
- The path doesn't start with `/`: `createFromFile: path must be absolute (start with '/'), got 'fonts/brand.ttf'`.

**`Error`**

The file doesn't exist: throws an `Error` whose `name` is `'RuntimeException'` and whose `message` is `Font asset not found ` followed by the path.

## Description

- A file that exists but isn't a font doesn't throw: you get a `Typeface`, and text using it is drawn in the system's default font.
- Fonts in the project's `assets/` are read with [`Typeface.createFromAsset()`](createfromasset.md). A path built from [`application.fileSystem.assets`](../file-system/assets.md) isn't a real file on the phone; this method can't read it and throws `RuntimeException`.
- The recommended way is to read it once, keep it in a variable, and write this same object to every `TextView` that needs it. A typeface object is immutable and can be used by any number of views at once.
- For a bold or italic version of the same typeface, call [`Typeface.create()`](create.md) with the typeface you read as `family`.

## Examples

```js
async function loadBrandFont() {
  const fs = application.fileSystem;
  const path = fs.files + '/brand.ttf';
  if (!(await fs.exists(path))) {
    const response = await fetch('https://example.com/fonts/brand.ttf');
    if (!response.ok) throw new Error('download failed: ' + response.status);
    await fs.writeBytes(path, await response.blob());
  }
  return Typeface.createFromFile(path);
}

application.addEventListener('activitycreate', async (e) => {
  const title = new TextView();
  title.text = 'Nacre';
  title.textSize = 32;
  e.activity.contentView = title;
  title.typeface = await loadBrandFont();
});
```

**Effect**

- The first time the app is opened, the font is downloaded and saved in the `files` directory; after that, the file is read directly.
- Once the font has been read, `Nacre` on the activity switches to the typeface from `brand.ttf`.

```js
try {
  Typeface.createFromFile(application.fileSystem.files + '/missing.ttf');
} catch (err) {
  if (err instanceof Error) console.log(err.name);
}
```

**Result**: When there is no `missing.ttf` in the `files` directory, the console prints `RuntimeException`.

## Corresponding Android API

`Typeface.createFromFile(String path)` and `createFromFile(File file)`. Here it takes the path as a string, which must be absolute. When the file doesn't exist, the `RuntimeException` Java throws is handed to JS as it is, and `name` is its class name.

## See also

- [`Typeface.createFromAsset()`](createfromasset.md): read a font in the project's `assets/`
- [`Typeface.create()`](create.md): change the weight or italic based on the typeface you read
- [`TextView`: `typeface`](../text-view/typeface.md): write a typeface to text
- [Read and write files](../../guides/files.md)
