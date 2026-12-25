---
type: reference
native: android.content.SharedPreferences
status: partial
---

# `SharedPreferences`

**`SharedPreferences`** represents the app's local storage: a set of key-value pairs where the key is a string and the value is a string, number, boolean, array or plain object. Values are kept on the phone and can still be read after the app's process ends and starts again. It is for user settings and small amounts of state, such as the theme, the last page opened, or the launch count.

There is only one `SharedPreferences` in an app, and you get it from [`application.storage`](application/storage.md). It does not depend on an activity, so you can use it at the top level of `main.js`.

Reading and writing are both synchronous: [`get()`](shared-preferences/get.md) returns the value directly, and when [`set()`](shared-preferences/set.md) returns the new value is already in effect, so reading right after it gives the new value. The system writes to the phone's storage in the background, and your code does not wait for it.

Files and large chunks of data belong in [`application.fileSystem`](file-system.md). For how to choose and how to use them, see the guide [Save user settings](../guides/save-settings.md).

**Inheritance**: `EventTarget` → `SharedPreferences`

## Constructor

It cannot be created with `new`: `new SharedPreferences()` throws a `TypeError` with the message `Illegal constructor: SharedPreferences is created by the system, not by new`. The only instance comes from [`application.storage`](application/storage.md).

## Instance methods

The first argument `key` of `get()`, `set()`, `remove()` and `has()` must be a string. Any other type throws a `TypeError` with the message `<method name>: key must be a string`, for example `get: key must be a string`.

| Method | Description |
| --- | --- |
| [`get()`](shared-preferences/get.md) | Reads a key and returns the stored value; returns `null` if there is no such key |
| [`set()`](shared-preferences/set.md) | Writes a key; a value of `null` deletes the key |
| [`remove()`](shared-preferences/remove.md) | Deletes a key |
| [`has()`](shared-preferences/has.md) | Whether the key exists |
| [`keys()`](shared-preferences/keys.md) | All the keys |
| [`clear()`](shared-preferences/clear.md) | Deletes all the keys |

To listen for events, use the inherited `addEventListener()` and `removeEventListener()`.

## Events

| Event | When it fires |
| --- | --- |
| [`change`](shared-preferences/change-event.md) | After a key is written or deleted, or after everything is cleared. The event object is a [`SharedPreferencesChangeEvent`](shared-preferences-change-event.md), and `key` is the key that changed |

`change` is the only event `SharedPreferences` fires. Listening for any other name does not raise an error: it is treated as a custom event, and fires only when you dispatch it yourself with [`dispatchEvent()`](event-target/dispatchevent.md).

## Which values can be stored

| Can be stored | Cannot be stored |
| --- | --- |
| Strings, without unpaired surrogates | `undefined` (to delete a key, store `null`) |
| Finite numbers | `NaN`, `Infinity`, `-Infinity` |
| Booleans | Functions, Symbols, BigInts |
| Arrays whose elements are also storable values | `Date`, `Map`, `Blob`, instances of your own classes, native objects such as views |
| Plain objects whose property values are also storable values | `null` inside an array or object, `undefined` inside an array |
| | Structures that reference themselves |

A property whose value is `undefined` in an object is treated as absent and not written: storing `{ a: undefined, b: 1 }` reads back `{ b: 1 }`. The same object may appear twice in a value; that does not count as referencing itself.

When you store a value that cannot be stored, [`set()`](shared-preferences/set.md) throws on the spot and the key keeps its old value: it throws a `TypeError` when the value is `undefined`, and in every other case a [`DOMException`](dom-exception.md) whose `name` is `'DataCloneError'`. For the message in each case, see [`set()`](shared-preferences/set.md#exceptions).

A value read back has the same type as the one stored: store a number and you read a number, store `false` and you read `false`, store an object and you read an object, and `0.1` reads back as `0.1`. A read array or object is a fresh copy; changing it does not change the stored value, and you have to call `set()` again to save it.

Values are stored as text in the app's own data directory, unencrypted. Do not put secrets such as tokens and passwords here. The runtime does not limit the size of a single value or the number of keys. `get()` and `set()` complete synchronously on the main thread where JS runs, so put large chunks of data in [files](file-system.md): file reads and writes happen in the background.

## How long the data is kept

| Situation | Is the data still there? |
| --- | --- |
| The app goes to the background and comes back | Yes |
| The app's process ends and the app is opened again | Yes |
| The app is installed over the existing one (without uninstalling first) | Yes |
| The user uninstalls the app | No, the data is deleted along with the app |

## Examples

Storage involves no UI, so this code runs as is at the top level of `main.js`.

```js
const storage = application.storage;

// Count launches. get() returns null when the key does not exist
const before = storage.get('launchCount');
const launches = (typeof before === 'number' ? before : 0) + 1;
storage.set('launchCount', launches);
console.log('Launch number', launches);

// Use a default for a setting that was never written
const theme = storage.get('theme') ?? 'auto';
console.log('Theme:', theme);
```

**Result**

- The first time the app is opened, the console prints `Launch number 1` and `Theme: auto`, in that order.
- End the process and open it again, and it prints `Launch number 2` and `Theme: auto`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `context.getSharedPreferences(name, Context.MODE_PRIVATE)` | `application.storage`. There is only this one, and you cannot open another by name |
| `prefs.getString("k", null)`, `getInt`, `getBoolean`, and so on | `storage.get('k')`, which returns the type that was stored; `null` if there is none, and there is no default-value parameter |
| `prefs.edit().putString("k", v).apply()` and so on | `storage.set('k', v)`. No distinction by type, no `Editor`, and no `apply()` / `commit()` |
| `prefs.edit().remove("k").apply()` | `storage.remove('k')` or `storage.set('k', null)` |
| `prefs.contains("k")` | `storage.has('k')` |
| `prefs.getAll().keySet()` | `storage.keys()` |
| `prefs.edit().clear().apply()` | `storage.clear()` |
| `registerOnSharedPreferenceChangeListener(l)` | `storage.addEventListener('change', l)` |

Values are all encoded as JSON text and stored with `putString` in a file of the runtime's own (`nacre`), not the one behind `PreferenceManager.getDefaultSharedPreferences()`. Values that native code wrote to other files cannot be read here.

## See also

- [Save user settings](../guides/save-settings.md): choosing between the two kinds of storage, defaults, storing objects and times, listening for changes
- [`application.storage`](application/storage.md): where to get it
- [`FileSystem`](file-system.md): files and large chunks of data go there
- [`SharedPreferencesChangeEvent`](shared-preferences-change-event.md): the event object of the `change` event
