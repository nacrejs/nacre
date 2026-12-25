---
type: reference
native: DDMatchCalendarEvent.startTimeZone
---

# `DDMatchCalendarEvent`：`startTimeZone` 属性

**`startTimeZone`** 属性是开始时间所在的时区，是时区的标识。

## 值

字符串或 `null`。

- 只读。给它赋值抛 `TypeError`。
- 开始时间所在的时区，是时区的标识，比如 `'America/Los_Angeles'`。文字里没写时区时是 `null`。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Meeting on July 4, 2027 at 3pm.';
scratch.detectValuesForPatterns(['calendarEvent']).then((found) => {
  const match = found.calendarEvent === undefined ? undefined : found.calendarEvent[0];
  console.log(match === undefined ? '没认出来' : match.startTimeZone);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `startTimeZone` 的值。

## 对应的 iOS API

`DDMatchCalendarEvent.startTimeZone`。ObjC 里是 `NSTimeZone`，这里是它的标识 `name`。

## 参见

- [`DDMatchCalendarEvent`](../dd-match-calendar-event.md)
