---
type: reference
native: DDMatchCalendarEvent.startTimeZone
---

# `DDMatchCalendarEvent`: `startTimeZone` property

The **`startTimeZone`** property is the time zone of the start time, as a time zone identifier.

## Value

A string or `null`.

- Read-only; assigning to it throws `TypeError`.
- The time zone of the start time, as a time zone identifier such as `'America/Los_Angeles'`. When the text does not state a time zone, it is `null`.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Meeting on July 4, 2027 at 3pm.';
scratch.detectValuesForPatterns(['calendarEvent']).then((found) => {
  const match = found.calendarEvent === undefined ? undefined : found.calendarEvent[0];
  console.log(match === undefined ? 'Not recognized' : match.startTimeZone);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `startTimeZone`.

## Corresponding iOS API

`DDMatchCalendarEvent.startTimeZone`. In ObjC it is an `NSTimeZone`; here it is its identifier, `name`.

## See also

- [`DDMatchCalendarEvent`](../dd-match-calendar-event.md)
