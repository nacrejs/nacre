---
type: reference
native: UISceneSession.userInfo
---

# `UISceneSession`: `userInfo` property

The **`userInfo`** property holds the app's own data, saved by the system.

## Value

A plain object, or `null`.

- Readable and writable.
- Writing `null` or `undefined` clears it; reading it afterward gives `null`.
- Values can only be strings, finite numbers, booleans, arrays, and plain objects, nested in any way. An object property whose value is `undefined` is treated as absent and isn't written.
- After writing, reading it within the same run returns what was written.
- No event fires when it changes: only the app's code changes it.

### Invalid values

An invalid write throws, and the previous value stays.

- A value that is not an object, or is an array, throws `TypeError`: `userInfo must be a plain object or null, got string`. What follows `got` is the value's type; for an array it is `an array`.
- A value containing something that can't be stored throws a [`DOMException`](../dom-exception.md) whose `name` is `'DataCloneError'`. Which values can't be stored and how the message is written are the same as for [`set()` of `application.storage`](../storage/set.md#exceptions), with `userInfo` at the start of the message: for example `userInfo.when: only plain objects can be stored, got Date` or `userInfo.n: null cannot be stored; only strings, finite numbers, booleans, arrays and plain objects of those`.
- Objects with a `toJSON` method can't be stored either: the method is a function member.

## Examples

```js
application.addEventListener('sceneconnect', (e) => {
  const session = e.scene.session;
  const info = session.userInfo;
  if (info && info.kind === 'mailDetail') {
    console.log('was viewing mail', info.mailId);
  } else {
    console.log('no record, showing home');
  }
  session.userInfo = { kind: 'mailDetail', mailId: 42 };
});
```

**Effect**: The first run prints `no record, showing home`. After writing, reading `session.userInfo` within the same run returns what was written.

## Corresponding iOS API

`UISceneSession.userInfo`.

## See also

- [Creating windows and handling scenes](../../guides/scenes-and-windows.md#where-data-goes)
