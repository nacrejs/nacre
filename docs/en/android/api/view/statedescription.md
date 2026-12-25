---
type: reference
native: "android.view.View#setStateDescription"
---

# `View`: `stateDescription` property

The **`stateDescription`** property is the **state** the screen reader (TalkBack) reads after the name: information that changes, such as "On" or "Item 1 of 3".

## Value

A string, or `null`.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system.
- Default: `null`, no state.
- When the state changes, write the new value yourself; it doesn't follow the interface.
- Like [`contentDescription`](contentdescription.md), when it isn't an empty string it makes a view whose [`importantForAccessibility`](importantforaccessibility.md) is `'auto'` a focus point for the screen reader.
- TalkBack says the state before the name, like "60 percent, Volume".

### Invalid values

It doesn't report an error. The value is converted to a string with `String()`, and `null` and `undefined` give `null`.

## Examples

```js
const wifi = new TextView();
wifi.text = 'Wi-Fi';
let on = true;
wifi.stateDescription = 'On';
wifi.addEventListener('click', () => {
  on = !on;
  wifi.stateDescription = on ? 'On' : 'Off';
});
console.log(wifi.stateDescription);
```

**Result**: The console prints `On`. After it is put in an activity, the screen reader says "On, Wi-Fi"; after a tap, the state it says becomes "Off".

## Corresponding Android API

`View.setStateDescription(CharSequence)` and `getStateDescription()`.

## See also

- [`contentDescription`](contentdescription.md): the name
- [Make the screen reader read your interface correctly](../../guides/accessibility.md)
