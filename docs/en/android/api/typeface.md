---
type: reference
native: android.graphics.Typeface
status: partial
---

# `Typeface`

**`Typeface`** represents a typeface: a font family, plus a weight and whether it is italic. Write it to the [`typeface`](text-view/typeface.md) property of a [`TextView`](text-view.md) and the text is drawn in this typeface.

A font family is a group of fonts with the same design style, such as the system's sans-serif, serif and monospace fonts. The text size isn't part of the typeface; it is written on the `TextView`'s [`textSize`](text-view/textsize.md).

A `Typeface` object is immutable: once you have it, neither the weight nor the italic can be changed. To change the weight, use [`Typeface.create()`](typeface/create.md) to get another one based on it. It isn't a view and isn't either free or attached; it can be used as soon as you have it, and written to many views at once. It doesn't dispatch events.

**Inheritance**: no parent class.

For how to change the typeface of text and make it bold, see the guide [Displaying text](../guides/text.md).

## Constructor

It can't be created with `new`. `new Typeface()` throws:

```
TypeError: Illegal constructor: Typeface is created by the system, not by new
```

Typeface objects come from the static properties and static methods below.

## Static properties

All are read-only. Each read returns the same object.

| Property | Description |
| --- | --- |
| [`Typeface.DEFAULT`](typeface/default.md) <small>read-only</small> | The system's default typeface, which `TextView` uses by default |
| [`Typeface.SANS_SERIF`](typeface/sans_serif.md) <small>read-only</small> | The system's sans-serif typeface, the same object as `DEFAULT` |
| [`Typeface.SERIF`](typeface/serif.md) <small>read-only</small> | The system's serif typeface |
| [`Typeface.MONOSPACE`](typeface/monospace.md) <small>read-only</small> | The system's monospace typeface |

## Static methods

| Method | Description |
| --- | --- |
| [`Typeface.create()`](typeface/create.md) | Get a typeface by font family, weight and italic |
| [`Typeface.createFromAsset()`](typeface/createfromasset.md) | Read a font file from the project's `assets/` directory |
| [`Typeface.createFromFile()`](typeface/createfromfile.md) | Read a font file on the phone by its absolute path, such as one that was downloaded and saved |

## Instance properties

All are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`weight`](typeface/weight.md) <small>read-only</small> | The weight, 1 to 1000 |
| [`isItalic`](typeface/isitalic.md) <small>read-only</small> | Whether it is italic |

## Weight

The weight is an integer from 1 to 1000; the larger the number, the bolder. 400 is regular and 700 is bold. `Typeface.DEFAULT` is 400.

Which weights a font file itself provides is decided by the font.

## Examples

### Bold for the title, monospace for code

Starting from a blank app, the activity shows a bold title and a line of code in a monospace typeface.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 24;
  root.paddingEnd = 24;

  const title = new TextView();
  title.text = 'Install';
  title.textSize = 24;
  title.typeface = Typeface.create(null, { weight: 700 });

  const code = new TextView();
  code.text = 'npm install @nacrejs/cli';
  code.typeface = Typeface.MONOSPACE;

  root.addView(title);
  root.addView(code);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 16;
  });
});
```

**Effect**: Below the status bar is the bold "Install", and below it a line with the command in a monospace typeface.

### Using a font file from the project

```js
// The file is at assets/fonts/brand.ttf in the project
const brand = Typeface.createFromAsset('fonts/brand.ttf');
const brandBold = Typeface.create(brand, { weight: 700 });
console.log(brandBold.weight);
```

**Result**: The console prints `700`. `brand` and `brandBold` can be written to any number of `TextView`s.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `Typeface.DEFAULT` | `Typeface.DEFAULT` |
| `Typeface.create("serif", Typeface.NORMAL)` | `Typeface.create('serif')` |
| `Typeface.create(Typeface.DEFAULT, Typeface.BOLD)` | `Typeface.create(Typeface.DEFAULT, { weight: 700 })` |
| `Typeface.create(tf, 300, true)` | `Typeface.create(tf, { weight: 300, italic: true })` |
| `Typeface.createFromAsset(getAssets(), "fonts/brand.ttf")` | `Typeface.createFromAsset('fonts/brand.ttf')` |
| `Typeface.createFromFile(new File(getFilesDir(), "brand.ttf"))` | `Typeface.createFromFile(application.fileSystem.files + '/brand.ttf')` |
| `tf.getWeight()` / `tf.isItalic()` | `tf.weight` / `tf.isItalic` |
| `tv.setTypeface(tf)` | `tv.typeface = tf` |

Java's `style` (`Typeface.BOLD`, `Typeface.ITALIC`) is split into the two options `weight` and `italic` in JS.

## See also

- [`TextView`](text-view.md): the view that uses a typeface, which has the `typeface` property
- [`fontVariationSettings`](text-view/fontvariationsettings.md): the axes of a variable font, such as arbitrary weights
- [Displaying text](../guides/text.md): bold, italic, and using a font file from the project
