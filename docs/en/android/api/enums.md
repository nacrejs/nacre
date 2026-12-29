---
type: concept
---

# Enums

**Enums** represent values chosen from a fixed set of options—for example, `LinearLayout.orientation` is `'horizontal'` or `'vertical'`, and `View.visibility` is `'visible'`, `'invisible'`, or `'gone'`. Many Android `@IntDef` and Java enum constants become camelCase strings in Nacre, while traditional bitmask flags remain static integer constants.

```js
application.addEventListener('activitycreate', (e) => {
  const column = new LinearLayout(e.activity);
  column.orientation = 'vertical';
  console.log(column.orientation);
});
```

**Result**: The console prints `vertical`.

## String enums

Properties and parameters declared as string union types use prefix-stripped camelCase names and are case-sensitive:

| Java constant | JS value |
| --- | --- |
| `LinearLayout.VERTICAL` | `'vertical'` |
| `View.VISIBLE` / `View.INVISIBLE` / `View.GONE` | `'visible'` / `'invisible'` / `'gone'` |
| `View.TEXT_ALIGNMENT_CENTER` | `'center'` |
| `ImageView.ScaleType.CENTER_CROP` | `'centerCrop'` |
| `TextUtils.TruncateAt.END` | `'end'` |
| `WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE` | `'resize'` |

## Integer constants and bitmasks

Flag sets combined with bitwise OR (`|`) and APIs that pass integer masks use static integer constants or static methods:

- **`Gravity`**: `Gravity.TOP | Gravity.START`, `Gravity.CENTER_HORIZONTAL`, etc.
- **`InputType`**: `InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS`, etc.
- **`EditorInfo`**: `EditorInfo.IME_ACTION_SEARCH`, `EditorInfo.IME_ACTION_DONE`, etc.
- **`LayoutParams`**: `LayoutParams.MATCH_PARENT` (`-1`), `LayoutParams.WRAP_CONTENT` (`-2`).
- **[`WindowInsetsType`](window-insets-type.md)**: `WindowInsetsType.statusBars() | WindowInsetsType.navigationBars()`.

A few APIs take arrays of option strings—for example, [`WindowInsetsController`](window-insets-controller.md) `systemBarsAppearance` and `setSystemBarsAppearance()` use `['lightStatusBars', 'lightNavigationBars']`.

## Invalid enum values

### 1. Properties that warn and keep the previous value

Some host and view enum properties log a `[Nacre]` warning and ignore invalid writes instead of throwing:

```js
const column = new LinearLayout(activity);
column.orientation = 'vertical';
// @ts-expect-error misspelled orientation
column.orientation = 'diagonal';
console.log(column.orientation); // still 'vertical'
```

This applies to `LinearLayout.orientation`, `Activity.requestedOrientation`, `Activity.volumeControlStream`, `Activity.softInputAdjust`, `ViewGroup.touchIntercept`, `WindowInsetsController.systemBarsBehavior`, and similar properties.

### 2. Properties and methods that throw `TypeError`

Other properties and all enum-accepting methods throw `TypeError` on unknown values:

- For example, `TextView.textAlignment = 'middle'` throws `TypeError`.
- For example, `NetworkCapabilities.hasCapability('quantumLink')` and `View.performHapticFeedback('bogus')` throw `TypeError`.

## Catching errors while writing code

With `@nacrejs/types/android` enabled, TypeScript declares every enum as a string union type so invalid names are flagged directly in your editor.

## Comparison with Android native APIs

| Java | JS |
| --- | --- |
| `layout.setOrientation(LinearLayout.VERTICAL)` | `layout.orientation = 'vertical'` |
| `tv.setGravity(Gravity.CENTER_HORIZONTAL \| Gravity.BOTTOM)` | `tv.gravity = Gravity.CENTER_HORIZONTAL \| Gravity.BOTTOM` |
| `tv.setEllipsize(TextUtils.TruncateAt.END)` | `tv.ellipsize = 'end'` |
| `insets.getInsets(WindowInsets.Type.systemBars())` | `insets.getInsets(WindowInsetsType.systemBars())` |

## See also

- [How the runtime works](how-it-works.md#errors): error-handling rules
- [Native classes](native-classes.md): class and member mapping rules
