---
type: reference
native: UIApplicationProtectedDataDidBecomeAvailable
---

# `Application`: `protecteddataavailable` event

The **`protecteddataavailable`** event fires when the device is unlocked and encrypted, protected files can be read.

## Syntax

```
application.addEventListener('protecteddataavailable', (event) => { })
```

## Event object

`Event`, with only the basic fields. Read the new value from [`application.protectedDataAvailable`](protecteddataavailable.md). Not cancelable.

## When it fires

- After the device is unlocked.

## Examples

```js
application.addEventListener('protecteddataavailable', () => {
  console.log('Encrypted files readable', application.protectedDataAvailable);
});
```

**Effect**: prints `Encrypted files readable true` after the device is unlocked.

## Corresponding iOS API

`UIApplicationProtectedDataDidBecomeAvailable`.

## See also

- [`protecteddataunavailable`](protecteddataunavailable-event.md)
