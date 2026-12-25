---
type: reference
native: "android.graphics.Typeface#create"
---

# `Typeface.create()` static method

The **`Typeface.create()`** static method returns a [`Typeface`](../typeface.md) for a font family, weight and italic.

## Syntax

```
Typeface.create(family)
Typeface.create(family, { weight, italic })
```

### Parameters

**`family`**

Which font family to get, one of the following three:

- A `Typeface`: use this typeface as the base and replace the members given in options.
- The name of a font family, a string, such as `'sans-serif'`, `'serif'` or `'monospace'`. A value of any other type is converted to a string with `String()`.
- `null`: the system's default font family. So is `undefined`.

**`options.weight`**

Optional. The weight, an integer from 1 to 1000, where 400 is regular and 700 is bold. A fraction is truncated toward zero. If omitted, `family`'s own weight is used.

**`options.italic`**

Optional. Whether it is italic, a boolean, converted as a truthy or falsy value. If omitted, `family`'s own is used.

When the whole options is `null` or `undefined`, it is the same as an empty object.

### Return value

A `Typeface`.

- `weight` is the number you gave, and `isItalic` is the value you gave; whatever you omitted follows `family`.
- When `family` is a `Typeface` and neither `weight` nor `italic` is given, what is returned is `family` itself: `Typeface.create(Typeface.SERIF) === Typeface.SERIF` is `true`.
- When `family` is a name and neither is given, the regular typeface of that font family is returned. For example, `Typeface.create('serif')` has a `weight` of `400`.

### Exceptions

**`TypeError`**

- No argument passed: `Failed to execute 'create' on 'Typeface': 1 argument required, but only 0 present.`
- The second argument is not an object, for example the string `'bold'` was passed: `Failed to execute 'create': parameter 2 is not of type 'object'.`
- `weight` is not a finite number: `create: expected a finite number, got "abc"`.

**`RangeError`**

`weight` is not between 1 and 1000 after truncation: `Failed to execute 'create' on 'Typeface': weight 1001 is out of range [1, 1000]`.

## Description

The typeface object returned is immutable. To get several weights of the same typeface, call `create()` once for each.

The `Typeface` you get doesn't belong to any view or activity; you can keep it in a variable and write it to any number of `TextView`s.

## Examples

```js
const bold = Typeface.create(null, { weight: 700 });
const serifItalic = Typeface.create('serif', { italic: true });
const boldItalic = Typeface.create(bold, { italic: true });
console.log(bold.weight, serifItalic.weight, serifItalic.isItalic, boldItalic.weight, boldItalic.isItalic);
```

**Result**: The console prints `700 400 true 700 true`. What you omitted follows `family`: `serifItalic` keeps the serif family's 400, and `boldItalic` keeps `bold`'s 700.

```js
const title = new TextView();
title.text = 'Title';
title.typeface = Typeface.create(null, { weight: 700 });
```

**Effect**: After being put in an activity, `title` is shown in the bold of the system's default font family.

```js
try {
  Typeface.create(null, { weight: 1200 });
} catch (err) {
  console.log(String(err));
}
```

**Result**: The console prints `RangeError: Failed to execute 'create' on 'Typeface': weight 1200 is out of range [1, 1000]`.

## Corresponding Android API

`Typeface.create(Typeface family, int weight, boolean italic)`, `Typeface.create(Typeface family, int style)` and `Typeface.create(String familyName, int style)`. Java's overloads are combined into one in JS: `family` takes a `Typeface` or a name; `style`'s `BOLD` and `ITALIC` become the options `weight` and `italic`, and whatever you omit follows `family`, so you don't have to read it out and pass it again.

## See also

- [`Typeface`](../typeface.md#weight): the values for weight
- [`Typeface.DEFAULT`](default.md), [`Typeface.SERIF`](serif.md), [`Typeface.MONOSPACE`](monospace.md): system typefaces you can use as `family`
- [`TextView`: `typeface`](../text-view/typeface.md): write a typeface to text
