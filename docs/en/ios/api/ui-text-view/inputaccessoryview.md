---
type: reference
native: UITextView.inputAccessoryView
---

# `UITextView`: `inputAccessoryView` property

The **`inputAccessoryView`** property is the view attached above the keyboard when it appears. In a text view, Return inserts a line break, so a Done button for dismissing the keyboard usually goes here.

## Value

A [`UIView`](../ui-view.md), or `null`.

- Readable and writable.
- The default value is `null`.
- Reading returns the same object that was written.
- Writing `null` or `undefined` removes it.
- Writing it while input is in progress takes effect immediately.
- It can be any view, and the same view can be shared by several inputs. The other rules are the same as for [the property of the same name on `UITextField`](../ui-text-field/inputaccessoryview.md).
- There is no change event: only the app's own code changes it.

### Invalid values

- Writing a native object that isn't a view throws `TypeError: inputAccessoryView needs a UIView or null`.
- Writing a plain value such as a number or string throws `TypeError: inputAccessoryView needs a native object or null, got 5`.

In both cases the previous value is kept.

## Examples

```js
const input = new UITextView();
const bar = new UIToolbar();
const done = UIBarButtonItem.systemItem('done');
done.addEventListener('click', () => input.resignFirstResponder());
bar.items = [UIBarButtonItem.flexibleSpace(), done];
bar.sizeToFit();
input.inputAccessoryView = bar;
```

**Effect**: on focus the system places the toolbar in a window and removes it on blur (live swap and `null` while editing are verified in simulator acceptance); tapping the bar button is **not verified in the simulator**.

## Corresponding iOS API

`UITextView.inputAccessoryView`. There's no need to call `reloadInputViews` after changing it.

## See also

- [`UIToolbar`](../ui-toolbar.md)
- [`inputView`](inputview.md)
