---
type: reference
native: android.text.InputFilter
---

# `BeforeInputEvent`

**`BeforeInputEvent`** represents one change the user is making to the content of a text field, before the change is made.

The [`beforeinput`](edit-text/beforeinput-event.md) event of [`EditText`](edit-text.md) is a `BeforeInputEvent`. It says that this change will replace the part of the content from `start` to `end` with `data`. If a listener calls `preventDefault()`, the change is not made.

**Inheritance**: [`Event`](event.md) → `BeforeInputEvent`

## Constructor

[`BeforeInputEvent()`](before-input-event/constructor.md)

Creates a `BeforeInputEvent`. The runtime creates it itself when it fires `beforeinput`. App code can also use it to build an event object and fire it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener.

## Instance properties

`BeforeInputEvent` also inherits the properties of [`Event`](event.md); the most commonly used are `type`, `target`, and `cancelable`. All the properties in the table below are read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`start`](before-input-event/start.md) <small>read-only</small> | Where the part to be replaced starts |
| [`end`](before-input-event/end.md) <small>read-only</small> | Where the part to be replaced ends |
| [`data`](before-input-event/data.md) <small>read-only</small> | The text to put in its place |
| [`isComposing`](before-input-event/iscomposing.md) <small>read-only</small> | Whether the input method is composing text |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` do not return them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Which events use this class

| Object | Event |
| --- | --- |
| [`EditText`](edit-text.md) | [`beforeinput`](edit-text/beforeinput-event.md) |

A `beforeinput` fired by the runtime is cancelable: `cancelable` is `true`, and if a listener calls `preventDefault()`, the content does not change. While the input method is composing text, `cancelable` is `false`. Listeners run on the spot, and the system decides whether to make the change only after all listeners have run.

## Examples

```js
const field = new EditText();
field.maxLength = 6;
field.addEventListener('beforeinput', (e) => {
  const next = field.text.slice(0, e.start) + e.data + field.text.slice(e.end);
  console.log(e instanceof BeforeInputEvent, next);
});
```

**Effect**: Once the field is in an activity, before each change by the user, the console prints `true` and the content as it will be after the change.

## Corresponding Android API

There is no corresponding Java class. The closest thing is the parameters of `InputFilter.filter()`: `dstart` and `dend` are `start` and `end`, and the part of `source` that goes in is `data`.

## See also

- [`beforeinput`](edit-text/beforeinput-event.md): where this event is fired
- [`EditText`](edit-text.md)
- [Build a text field](../guides/text-input.md#allow-only-certain-characters)
