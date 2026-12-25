---
type: reference
native: "android.view.View#getAccessibilityClassName"
---

# `View`: `accessibilityRole` property

The **`accessibilityRole`** property tells the screen reader (TalkBack) what this view is: a button, a switch, a checkbox or something else. The screen reader says its type after its name, so the user knows what they can do with it. For a button or switch made of views, without this property the screen reader says only the name, not "button".

The names follow the WAI-ARIA `role` of the web (the word in `<div role="button">`).

## Value

`null`, or one of the strings below:

| Value | The screen reader treats it as |
| --- | --- |
| `'none'` | No type; only the name is said |
| `'button'` | A button |
| `'togglebutton'` | A toggle button: with a pressed and a released state |
| `'checkbox'` | A checkbox |
| `'radio'` | A radio button |
| `'switch'` | A switch |
| `'img'` | An image |
| `'textbox'` | An input field |
| `'slider'` | A slider dragged to adjust a value |
| `'progressbar'` | A progress bar |
| `'combobox'` | A drop-down selector |
| `'spinbutton'` | A picker that steps a number up and down |
| `'list'` | A list |
| `'grid'` | A grid |
| `'tablist'` | A group of tabs |
| `'pager'` | A group of pages flipped left and right |
| `'scrollview'` | An area that scrolls vertically |
| `'horizontalscrollview'` | An area that scrolls horizontally |

The last four aren't in WAI-ARIA; the names were made up here, and they are all lowercase too.

- Readable: yes. What you read back is always the value you wrote.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system. If it is changed while the view is in an activity, the screen reader uses the new value the next time it reads this view.
- Default: `null`. The screen reader judges by what the view itself is: for example, [`EditText`](../edit-text.md) is an input field, and no type is said for [`View`](../view.md) and [`TextView`](../text-view.md).
- `'none'` also removes the view's own type: for an `EditText` with `'none'` written, the screen reader no longer says that it is an input field.
- The checkable ones (`'checkbox'`, `'radio'`, `'switch'`, `'togglebutton'`) are used together with [`accessibilityChecked`](accessibilitychecked.md); only then does the screen reader say whether it is checked.
- `'switch'` with `accessibilityChecked` set to `true` or `false` is read with the words the system's own switch uses, "On" and "Off" (in the system language), the same as a system switch. If you write [`stateDescription`](statedescription.md), yours is read instead; reading `stateDescription` back still gives what you wrote, `null` if you wrote nothing.
- It only changes how the screen reader reads the view, not how the view looks or behaves: a view with `'button'` written doesn't become tappable because of it; to make it tappable, still add a [`click`](click-event.md) listener.
- A view with it written (any value but `null`) is always a focus point for the screen reader, even when [`importantForAccessibility`](importantforaccessibility.md) is `'auto'`, and stays one from then on; only `'no'` makes the screen reader skip it.

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change:

```
[Nacre] accessibilityRole has no value "buton"; expected one of: none / button / togglebutton / checkbox / radio / switch / img / textbox / slider / progressbar / combobox / spinbutton / list / grid / tablist / pager / scrollview / horizontalscrollview, ignored
```

Names are case-sensitive: `'checkBox'` also prints this warning. Writing `undefined` is the same as writing `null`.

## Examples

```js
const play = new ImageView();
play.contentDescription = 'Play';
play.accessibilityRole = 'button';
play.addEventListener('click', () => {
  console.log('Playback started');
});
console.log(play.accessibilityRole);
```

**Effect**: The console prints `button`. After it is put in an activity, when the screen reader stops on this icon it says "Play, button"; when the user double-taps, the console prints `Playback started`.

## Corresponding Android API

Java's `View` has no method for setting the type; the screen reader's type comes from the class name that `getAccessibilityClassName()` returns. To change it, you have to write a subclass that overrides it, or install a `View.AccessibilityDelegate` and call `info.setClassName(…)` in `onInitializeAccessibilityNodeInfo()`. Here you write a name, and the runtime hands over the matching class name for you: `'button'` is `android.widget.Button`, `'switch'` is `android.widget.Switch`, `'pager'` is `androidx.viewpager.widget.ViewPager`, and the others likewise.

## See also

- [`accessibilityChecked`](accessibilitychecked.md): whether it is checked
- [`contentDescription`](contentdescription.md): the name the screen reader says
- [Make the screen reader read your interface correctly](../../guides/accessibility.md#say-what-it-is)
