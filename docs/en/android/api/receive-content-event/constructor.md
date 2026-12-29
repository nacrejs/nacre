---
type: reference
---

# `ReceiveContentEvent()` constructor

The **`ReceiveContentEvent()`** constructor creates a [`ReceiveContentEvent`](../receive-content-event.md).

## Syntax

```
new ReceiveContentEvent(type, { clip })
new ReceiveContentEvent(type, { clip, source, isPlainTextRequested, linkUri, remaining, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime dispatches `'receivecontent'`.

**`options.clip`**

Required. Corresponds to [`clip`](clip.md). A [`ClipData`](../clip-data.md), put into the event object as it is, not copied.

**`options.source`**

Optional. Corresponds to [`source`](source.md). Converted to a string with `String()`; it must be one of the six names: `'app'`, `'clipboard'`, `'inputMethod'`, `'dragAndDrop'`, `'autofill'`, `'processText'`. Defaults to `'app'`.

**`options.isPlainTextRequested`**

Optional. Corresponds to [`isPlainTextRequested`](isplaintextrequested.md). Converted by truthiness (`Boolean()`). Defaults to `false`.

**`options.linkUri`**

Optional. Corresponds to [`linkUri`](linkuri.md). Converted to a string with `String()`; `null` stays `null`. Defaults to `null`.

**`options.remaining`**

Optional. Corresponds to [`remaining`](remaining.md). A [`ClipData`](../clip-data.md) or `null`. Defaults to `null` when omitted on construction (the runtime sets it to `clip` when dispatching `receivecontent`).

**`options.cancelable`**

Optional, a boolean, converted by truthiness. Defaults to `false`.

### Return value

The new `ReceiveContentEvent`.

### Exceptions

**`TypeError`**

- The event name is missing: `Failed to construct 'ReceiveContentEvent': 1 argument required, but only 0 present.`
- `clip` isn't a `ClipData` (including when `options` or `clip` is omitted): for example `ReceiveContentEvent: init.clip must be a ClipData, got undefined`.
- `source` isn't one of the six names: for example `ReceiveContentEvent: init.source has invalid value "keyboard"`.
- Called as a function, without `new`.

## Description

An event you dispatch yourself only runs the listeners: the value a listener writes to `remaining` stays on the event object and isn't handed to the view; the view's content doesn't change.

## Examples

```js
const clip = new ClipData({ items: [{ text: 'hello' }] });
const event = new ReceiveContentEvent('receivecontent', {
  clip,
  source: 'clipboard',
  remaining: null,
});
console.log(event.clip === clip, event.source, event.remaining, event.isPlainTextRequested, event.linkUri);
```

**Result**: The console prints `true clipboard null false null`.

## Corresponding Android API

There is no corresponding Java constructor. Java builds a `ContentInfo` with `new ContentInfo.Builder(clip, source)` and passes it to [`performReceiveContent()`](../view.md#instance-methods); what corresponds here is that method's options.

## See also

- [`ReceiveContentEvent`](../receive-content-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md): dispatch an event you created yourself
