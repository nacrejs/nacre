# Setting colors

This guide shows how to set colors on views, text, and layers: system/semantic `UIColor` values, fixed RGBA colors, Light/Dark Mode, and reading, comparing, and clearing colors. Full details live on the [`UIColor`](../api/ui-color.md) reference page.

## Recommended approach

Starting in `0.1.0`, color properties take and return **`UIColor` instances** directly (or `null` when nullable); color strings are no longer parsed at runtime. Define your app's palette centrally using `UIColor` constants:

```js
const Colors = {
  brand: UIColor.colorWithRed(0.345, { green: 0.337, blue: 0.839, alpha: 1 }),
  danger: UIColor.systemRedColor,
  text: UIColor.labelColor,
  overlay: UIColor.colorWithRed(0, { green: 0, blue: 0, alpha: 0.4 }),
};

const view = new UIView();
view.backgroundColor = Colors.brand;
```

**For colors that adapt to Light Mode and Dark Mode, prefer semantic colors** (`UIColor.labelColor`, `UIColor.systemBackgroundColor`), which the system adjusts for Light Mode, Dark Mode, and Increase Contrast. If a higher-level framework wants hex/`rgb()` string syntax, wrap that conversion over `UIColor.colorWithRed()` in JS.

## First example

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const box1 = new UIView();
  box1.frame = new CGRect(40, 100, 120, 80);
  box1.backgroundColor = UIColor.colorWithRed(0.345, { green: 0.337, blue: 0.839, alpha: 1 });
  page.view.addSubview(box1);

  const box2 = new UIView();
  box2.frame = new CGRect(40, 200, 120, 80);
  box2.backgroundColor = UIColor.colorWithRed(1, { green: 0.23, blue: 0.19, alpha: 0.5 });
  page.view.addSubview(box2);

  const box3 = new UIView();
  box3.frame = new CGRect(40, 300, 120, 80);
  box3.backgroundColor = UIColor.labelColor;
  page.view.addSubview(box3);

  console.log(box3.backgroundColor === UIColor.labelColor);
});
```

Other [properties that accept colors](../api/ui-color.md#properties-that-accept-colors) work the same way.

## Fixed colors and transparency

```js
const orange = UIColor.colorWithRed(1, { green: 0.584, blue: 0, alpha: 1 });
const translucentRed = UIColor.colorWithRed(1, { green: 0, blue: 0, alpha: 0.5 });
```

Components are `0–1`. For full transparency use `UIColor.clearColor`, or assign `null` on nullable properties.

## Following Light and Dark Mode

```js
page.view.backgroundColor = UIColor.systemBackgroundColor;
box1.backgroundColor = UIColor.secondarySystemBackgroundColor;
box2.backgroundColor = UIColor.separatorColor;
```

All 51 built-in static colors are listed under [Color names you can use](../api/ui-color.md#color-names-you-can-use).

## Reading and comparing colors

```js
box1.backgroundColor = UIColor.systemBlueColor;
console.log(box1.backgroundColor === UIColor.systemBlueColor);
```

## Removing a color

```js
box1.backgroundColor = null;
console.log(box1.backgroundColor); // null
```

## Layer colors in Light and Dark Mode

Layer colors (`layer.backgroundColor`, `layer.borderColor`, etc.) resolve to a `CGColor` snapshot at assignment time and don't update automatically on appearance changes. Reassign them in `traitchange`:

```js
box1.layer.borderWidth = 1;
box1.layer.borderColor = UIColor.separatorColor;

box1.addEventListener('traitchange', () => {
  box1.layer.borderColor = UIColor.separatorColor;
});
```

See [Light Mode and Dark Mode](../api/ui-color.md#light-mode-and-dark-mode) and [Supporting Dark Mode](dark-mode.md).

## See also

- [`UIColor`](../api/ui-color.md): 51 built-in static colors and `UIColor.colorWithRed()`
- [Supporting Dark Mode](dark-mode.md): reading appearance, overriding style, layer colors
- [`UIView`](../api/ui-view.md): `backgroundColor`
- [`CALayer`](../api/ca-layer.md): border and shadow colors
