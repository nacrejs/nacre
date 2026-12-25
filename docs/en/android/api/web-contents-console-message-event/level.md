---
type: reference
native: "android.webkit.ConsoleMessage#messageLevel"
---

# `WebContentsConsoleMessageEvent`: `level` property

The **`level`** property is the level of the message.

## Value

A string, one of the following four:

| Value | In the web page |
| --- | --- |
| `'info'` | `console.log()` and `console.info()`. `console.debug()` is also this on a Pixel 6 with Android 17 |
| `'warning'` | `console.warn()` |
| `'error'` | `console.error()`, and exceptions in the page that weren't caught |
| `'debug'` | A message the system reports at the debug level |

- Read-only. Assigning to it throws `TypeError`.
- When the event is created with [`new`](constructor.md) without it, it is `'info'`.

## Examples

```js
/** @param {WebContents} contents */
function collectErrors(contents) {
  /** @type {string[]} */
  const errors = [];
  contents.addEventListener('console-message', (e) => {
    if (e.level === 'error') errors.push(e.message);
  });
  return errors;
}
```

**Effect**: the returned array collects the errors the web page wrote and the descriptions of uncaught exceptions.

## Corresponding Android API

`ConsoleMessage.messageLevel()`: `WARNING` is `'warning'`, `ERROR` is `'error'`, `DEBUG` is `'debug'`, and the rest (`LOG`, `TIP`) are `'info'`.

## See also

- [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)
- [`console-message`](../web-contents/console-message-event.md)
