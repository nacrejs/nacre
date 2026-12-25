---
type: reference
native: "android.graphics.Typeface#createFromAsset"
---

# `Typeface.createFromAsset()` static method

The **`Typeface.createFromAsset()`** static method reads a font file in the project's `assets/` directory and returns its [`Typeface`](../typeface.md).

## Syntax

```
Typeface.createFromAsset(path)
```

### Parameters

**`path`**

A string, the path of the font file relative to the project's `assets/` directory. When the file is at `<project>/assets/fonts/brand.ttf`, write `'fonts/brand.ttf'`. The file is a TrueType (`.ttf`) or OpenType (`.otf`) font. A value of any other type is converted to a string with `String()`.

### Return value

A `Typeface`. The method is synchronous: it returns the typeface directly, not a `Promise`.

### Exceptions

**`TypeError`**

No argument passed: `Failed to execute 'createFromAsset' on 'Typeface': 1 argument required, but only 0 present.`

**`Error`**

The file can't be read, for example the path is wrong or the file doesn't exist: throws an `Error` whose `name` is `'RuntimeException'`.

## Description

The project's `assets/` directory is packaged into the app at build time, so reading a typeface needs neither the network nor an activity: you can call it at the top level of a file.

The recommended way is to read it once at the top level of the file, keep it in a variable, and write this same object to every `TextView` that needs it. A typeface object is immutable and can be used by any number of views at once.

For a bold or italic version of the same typeface, call [`Typeface.create()`](create.md) with the typeface you read as `family`.

## Examples

```js
// The file is at assets/fonts/brand.ttf in the project
const brand = Typeface.createFromAsset('fonts/brand.ttf');

application.addEventListener('activitycreate', (e) => {
  const title = new TextView();
  title.text = 'Nacre';
  title.textSize = 32;
  title.typeface = brand;
  e.activity.contentView = title;
});
```

**Effect**: `Nacre` on the activity is shown in the typeface from `brand.ttf`.

```js
try {
  Typeface.createFromAsset('fonts/missing.ttf');
} catch (err) {
  console.log(err instanceof Error, err.name);
}
```

**Result**: When `assets/fonts/missing.ttf` doesn't exist, the console prints `true RuntimeException`.

## Corresponding Android API

`Typeface.createFromAsset(AssetManager mgr, String path)`. JS doesn't pass an `AssetManager`; the path is relative to the project's `assets/` directory. When the file can't be read, the `RuntimeException` Java throws is handed to JS as it is, and `name` is its class name.

## See also

- [`Typeface.create()`](create.md): change the weight or italic based on the typeface you read
- [`TextView`: `typeface`](../text-view/typeface.md): write a typeface to text
- [Displaying text](../../guides/text.md)
