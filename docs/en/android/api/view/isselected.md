---
type: reference
native: "android.view.View#setSelected"
---

# `View`: `isSelected` property

The **`isSelected`** property says whether the view is the selected one: the tab of the current page in a row of tabs, the chosen segment of a segmented control. The screen reader (TalkBack) says "selected".

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system.
- Default: `false`.
- **Writing it on a parent changes the children too**, as on Android: when the value changes, every view inside it is written the same value, level by level. When the value doesn't change (writing `true` when it is already `true`), nothing is passed down; children added later don't follow; a value a child wrote itself is replaced only when the parent's value changes again.
- Because the system changes it too, while the view is in an activity it reads the system's value; when the view is taken out, the system's value is read back and kept, and set again when the view is put in an activity.
- When it becomes selected, the system sends a "selected" accessibility event, and the screen reader says "selected".
- It only changes the state, not the look: what the selected tab looks like is drawn by the app itself.
- On the cells of a list, write it in [`bindview`](../recycler-view/bindview-event.md).

### Invalid values

It doesn't throw and there is no warning. A value that isn't a boolean is converted by truthiness: `1` gives `true`; `0`, `''` and `null` give `false`.

## Examples

```js
const tabs = new LinearLayout();
tabs.orientation = 'horizontal';
tabs.accessibilityRole = 'tablist';
/** @type {TextView[]} */
const items = [];
for (const name of ['Bills', 'Stats', 'Settings']) {
  const tab = new TextView();
  tab.text = name;
  tab.accessibilityRoleDescription = 'Tab';
  tab.isSelected = name === 'Bills';
  tab.addEventListener('click', () => {
    for (const other of items) other.isSelected = other === tab;
  });
  items.push(tab);
  tabs.addView(tab);
}
console.log(items.map((t) => t.isSelected).join(','));
```

**Effect**: The console prints `true,false,false`. After it is put in an activity, tapping "Stats" makes it the selected one, and the other two are no longer selected. The screen reader says "selected" when it stops on the selected tab.

```js
const row = new LinearLayout();
const label = new TextView();
row.addView(label);
row.isSelected = true;
console.log(label.isSelected);
```

**Effect**: The console prints `true`: the parent is selected, so the view inside it is selected too.

## Corresponding Android API

`View.setSelected(boolean)`, `View.isSelected()`. `ViewGroup`'s `setSelected()` calls `dispatchSetSelected()` when the value changes, writing the same value to every child; the same happens here.

## See also

- [`accessibilityRoleDescription`](accessibilityroledescription.md): the type the screen reader says
- [`accessibilityCollectionItemInfo`](accessibilitycollectioniteminfo.md): the position in a list
- [Make the screen reader read your interface correctly](../../guides/accessibility.md#the-selected-item)
