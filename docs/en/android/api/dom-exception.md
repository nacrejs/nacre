---
type: reference
web: DOMException
---

# `DOMException`

**`DOMException`** represents an error classified by name. [`name`](dom-exception/name.md) says which kind of error it is, using names from the web standards, such as `'AbortError'` (canceled), `'NotFoundError'` (not found), and `'NotAllowedError'` (no permission); [`message`](dom-exception/message.md) is a one-sentence description; [`code`](dom-exception/code.md) is the legacy numeric code the web standards give that name.

When a runtime API fails and the meaning of the failure has a name in the web standards, what's thrown, or what a Promise rejects with, is a `DOMException`. When the error comes from the system, the system's original error hangs on `cause` as an `Error` whose `name` is the exception name the system gave; see [The original system error](#the-original-system-error).

It's a global class the runtime provides. App code can also create a `DOMException` itself or subclass it.

**Inheritance**: `Error` → `DOMException`

## Constructor

[`DOMException()`](dom-exception/constructor.md)

Creates an error with a description and a name.

## Static properties

[Error code constants](dom-exception/constants.md)

`DOMException.ABORT_ERR` and 24 other constants, each a legacy numeric code. Instances have the same 25 constants.

## Instance properties

Also inherits `stack` (the call stack) and `cause` from `Error`. When an error the runtime gives comes from the system, `cause` is an `Error` whose `name` is the exception name the system gave.

| Property | Description |
| --- | --- |
| [`name`](dom-exception/name.md) <small>read-only</small> | The error's category, such as `'AbortError'` |
| [`message`](dom-exception/message.md) <small>read-only</small> | A one-sentence description |
| [`code`](dom-exception/code.md) <small>read-only</small> | The legacy numeric code for the name; 0 for names without one |

## Concepts

### Which error the runtime throws

When a runtime API fails, what's thrown, or what a Promise rejects with, is one of these four:

| Situation | Thrown | Examples |
| --- | --- | --- |
| An argument has the wrong type | `TypeError` | A value other than a view where a view is required; a network request that couldn't complete (`fetch()` rejects with `TypeError`, as the web standard says) |
| An argument has the right type but is out of the allowed range | `RangeError` | An `index` for [`addView()`](view-group.md) beyond the number of children |
| The meaning of the failure has a name in the web standards | `DOMException` | A canceled request, a missing file, no permission |
| The arguments passed the checks, but the system still refuses | `Error` whose `name` is the exception name the system gave | [`AImageDecoder.decodeBitmap()`](a-image-decoder.md) reading a file that doesn't exist: the error's `name` is `'FileNotFoundException'` |

To tell what went wrong, check `name`. All four are instances of `Error`, and `name` is always a string: for `TypeError` and `RangeError` it's the class name, for `DOMException` it's the category name, and for the fourth kind it's the exception name the system gave, with the system's reason in `message`. To tell whether it's a `DOMException`, use `instanceof DOMException`.

### Names the runtime gives

The `DOMException`s the runtime gives use only these names:

| `name` | `code` | When it occurs |
| --- | --- | --- |
| `'AbortError'` | 20 | A request canceled by an [`AbortController`](abort-controller.md); the default abort reason of an [`AbortSignal`](abort-signal.md), such as when the `signal` of [`getCurrentLocation()`](location-manager/getcurrentlocation.md) is aborted; the activity that opened the photo picker destroyed before the user finished picking ([`pickVisualMedia()`](activity.md)); the system canceling a [biometric authentication](biometric-manager.md): the App left the foreground, or the activity was destroyed |
| `'TimeoutError'` | 23 | The abort reason when [`AbortSignal.timeout()`](abort-signal/timeout.md) expires; a [biometric authentication](biometric-manager.md) that waited too long without a result |
| `'HierarchyRequestError'` | 3 | The view tree would form a cycle: the child being added is the view itself or one of its ancestors |
| `'NotFoundError'` | 8 | [`application.fileSystem`](file-system.md) can't find a file or directory; [`removeView()`](view-group.md) given a view that isn't a child; nothing at a [`ContentResolver`](content-resolver.md) address; [`notify()`](notification-manager/notify.md) given a notification whose channel hasn't been created |
| `'NotAllowedError'` | 0 | No permission for file access; [`ContentResolver`](content-resolver.md) not letting this App do it, such as changing a row that's already been deleted; the user canceling a [biometric authentication](biometric-manager.md), tapping the button that closes it, or being locked out after too many failed tries; getting a position from [`LocationManager`](location-manager.md) without the location permission |
| `'NotSupportedError'` | 9 | [`ping()`](websocket/ping.md) on a [`WebSocket`](websocket.md); no App on the phone that can pick photos ([`pickVisualMedia()`](activity.md)); a [biometric authentication](biometric-manager.md) this phone can't do, such as with no fingerprint enrolled or without the sensor it needs; passing [`LocationManager`](location-manager.md) an option that only exists from Android 12 on Android 11; an algorithm, key format or parameter combination [`crypto.subtle`](subtle-crypto.md) doesn't support, such as RSA, the `'spki'` format, or an AES-GCM initialization vector shorter than 12 bytes |
| `'InvalidStateError'` | 11 | Can't be done in the current state: view or activity state is invalid for the operation; sending on a `WebSocket` that isn't connected; using a [`Bitmap`](bitmap.md) that's been recycled; opening the photo picker or the biometric dialog on an activity that's been destroyed; opening the photo picker on an activity, or [`BiometricManager`](biometric-manager.md) authentication again while it's still open |
| `'NetworkError'` | 19 | A web page failing to load; a `WebSocket` message that can't go into the send queue (the connection is closing, or the queue is full) |
| `'InvalidModificationError'` | 13 | File access: something already exists at the destination |
| `'QuotaExceededError'` | 22 | Device storage is full, such as during file access or when [`ContentResolver`](content-resolver.md) writes content; [`crypto.getRandomValues()`](crypto/getrandomvalues.md) asked for more than 65536 bytes at once |
| `'NoModificationAllowedError'` | 7 | File access: the storage is read-only, such as `assets` |
| `'TypeMismatchError'` | 17 | File access: the wrong kind of path, such as listing a file as a directory, or an invalid file name; `crypto.getRandomValues()` given a float array or a `DataView` |
| `'OperationError'` | 0 | File access failures with no more specific name; [`ContentResolver`](content-resolver.md) insert, update, delete and write failures with no more specific name; the system random source failing; a failed [`crypto.subtle`](subtle-crypto.md) operation, such as decrypting changed ciphertext or with the wrong key |
| `'SyntaxError'` | 12 | [`crypto.subtle`](subtle-crypto.md): a usage this kind of key can't have, or empty usages |
| `'InvalidAccessError'` | 15 | [`crypto.subtle`](subtle-crypto.md): the key's algorithm doesn't match the operation, its usages don't include the operation, or exporting a non-extractable key |
| `'DataError'` | 0 | [`crypto.subtle`](subtle-crypto.md): wrong key bytes or JWK on import, such as an AES key that isn't 16, 24 or 32 bytes |
| `'UnknownError'` | 0 | A [biometric authentication](biometric-manager.md) failing for another reason: the sensor couldn't process what it read, the system ran out of space, an error the phone's maker defined, or an error the runtime doesn't recognize |
| `'InvalidCharacterError'` | 5 | [`atob()` and `btoa()`](web-globals.md) meeting a character they can't handle |
| `'DataCloneError'` | 25 | [`structuredClone()`](web-globals/structuredclone.md) meeting a value it can't copy; the places that hand data to the system meeting a value that can't be handed over: `set()` of [`application.storage`](shared-preferences.md), `call()` and `callAsync()` of a [native module](native-module.md), and [`data`](a-notification/data.md) of an [`ANotification`](a-notification.md) |

Exactly when each name occurs, and the text of each `message`, is on each API's page.

### The original system error

When the error comes from the system, the `DOMException`'s `cause` is an `Error` standing for the error the system gave: its `name` is the exception name the system gave, and its `message` is the system's description.

- Errors from [`application.fileSystem`](file-system.md): the `cause`'s `name` is the name of the file operation's exception, such as `'NoSuchFileException'` for a missing file and `'FileAlreadyExistsException'` when the destination already exists.
- Errors from [`ContentResolver`](content-resolver.md): the `cause`'s `name` is the exception name the system gave, such as `'SecurityException'` when this App isn't allowed and `'FileNotFoundException'` when there's nothing at the address.
- A rejected [biometric authentication](biometric-manager.md): the `cause`'s `name` is `'BiometricPromptError'`, and it has an extra `code`, the reason it failed, such as `'userCanceled'`.

`name` tells you what category of error occurred, and in most cases it's all you need. To tell apart different causes under the same name, or to log the system's error code, read `cause`.

Errors the runtime determines on its own have no `cause`, such as a request canceled by an `AbortController` or a send on a `WebSocket` that isn't connected. Check that `cause` is an `Error` before reading it.

## Examples

### Tell apart errors when reading a file

```js
async function main() {
  const fs = application.fileSystem;
  try {
    await fs.readText(fs.files + '/missing.txt');
  } catch (err) {
    if (err instanceof DOMException && err.name === 'NotFoundError') {
      console.log('File not found', err.code);
      if (err.cause instanceof Error) {
        console.log(err.cause.name);
      }
    } else {
      throw err;
    }
  }
}
main();
```

**Result** (measured on a device):

- The first line prints `File not found 8`.
- The second line prints `NoSuchFileException`: the exception name the system gave.

### Give your own abort reason

```js
const controller = new AbortController();
controller.abort(new DOMException('The user left the page', 'AbortError'));
const reason = controller.signal.reason;
console.log(String(reason), reason instanceof DOMException);
```

**Result**: Prints `AbortError: The user left the page true`.

## Differences from the web

- Passing `null` as the constructor's `message` or `name` gives an empty string. On the web it gives the string `'null'`.
- Errors the runtime gives carry `cause` when they come from the system.

## See also

- [`AbortSignal`](abort-signal.md): the abort reason is `'AbortError'` by default and `'TimeoutError'` on timeout
- [`application.fileSystem`](file-system.md): every error file access can give
- [How the runtime works](how-it-works.md#errors): which error you get when something is written wrong
