---
type: reference
native: "-[NSMutableParagraphStyle init]"
---

# `NSMutableParagraphStyle()` constructor

The **`NSMutableParagraphStyle()`** constructor creates a mutable paragraph style.

## Syntax

```
new NSMutableParagraphStyle()
```

### Parameters

None.

### Return value

A new `NSMutableParagraphStyle` with all properties at their defaults, the same as [`NSParagraphStyle.defaultParagraphStyle`](../ns-paragraph-style/defaultparagraphstyle.md).

### Exceptions

None.

## Description

It can be subclassed with `class … extends NSMutableParagraphStyle`; the system doesn't call methods the subclass overrides. See [Subclassing native classes](../native-classes.md#subclassing-native-classes).

## Examples

```js
const style = new NSMutableParagraphStyle();
style.firstLineHeadIndent = 32;
const text = new NSAttributedString('A paragraph whose first line is indented by two characters.', {
  font: UIFont.systemFontOfSize(16),
  paragraphStyle: style,
});
```

**Effect**: The first line of this paragraph is indented 32 pt from the left (verified in simulator screenshots).

## Corresponding iOS API

`[[NSMutableParagraphStyle alloc] init]`.

## See also

- [`NSMutableParagraphStyle`](../ns-mutable-paragraph-style.md)
