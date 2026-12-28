# Save user settings

This guide covers how to use [`application.storage`](../api/shared-preferences.md) to save user settings and small amounts of state: giving settings defaults, storing objects and times, deleting, and updating the UI when a value changes. The details of each method are on the reference pages of [`SharedPreferences`](../api/shared-preferences.md).

## Choosing between the two kinds of storage

The runtime provides two ways to save data, and they differ in what data goes in them:

| Data to save | Which to use | Why |
| --- | --- | --- |
| User settings, switches, where the user last was, launch count | [`application.storage`](../api/shared-preferences.md) | Synchronous reads and writes; a value can be a number, boolean, array or object directly |
| Downloaded files, image caches, large amounts of business data, binary content | [`application.fileSystem`](../api/file-system.md) | Saved as files, with reads and writes in the background; you can put them in a cache directory the system may clear, or in a directory it does not clear |

Neither is encrypted.

## Recommended practice

- **Put the defaults in one object and fill them in with `??` when reading.** `get()` returns `null` for a key that was never written, and `storage.get('theme') ?? defaults.theme` gives the default. The defaults appear in one place only.
- **Store a group of settings that are always read and written together as one object.** `set('profile', { name, level })` is one write and one `change` event. Independent settings each get their own key, so changing one does not require reading out and writing back a whole object.
- **Store times as millisecond timestamps.** A `Date` object cannot be stored; store the number from `Date.now()`, and restore it with `new Date(n)` after reading.
- **Use `key` in a `change` listener to pick out the keys you care about.** The event's `key` is the key that changed, and is `null` when everything was cleared.

## A first example

The code below gives settings defaults, reads and writes a setting, counts launches, and listens for changes in the storage. Storage involves no UI, so this code runs as is at the top level of `main.js`.

```js
const storage = application.storage;

// 1. Put the defaults in one place
const defaults = { theme: 'auto', pageSize: 20 };

// 2. Read a setting. Use the default if it was never written
console.log('Theme:', storage.get('theme') ?? defaults.theme);

// 3. Count launches. get() returns null when the key does not exist
const before = storage.get('launchCount');
const launches = (typeof before === 'number' ? before : 0) + 1;
storage.set('launchCount', launches);
console.log('Launch number', launches);

// 4. Listen for changes. key is the key that changed
storage.addEventListener('change', (e) => {
  if (e.key === 'theme') {
    console.log('Theme changed to:', storage.get('theme'));
  }
});

// 5. Change a setting
storage.set('theme', 'dark');
```

**Result**

- The first time the app is opened, the console prints `Theme: auto`, `Launch number 1` and `Theme changed to: dark`, in that order.
- End the process and open it again, and it prints `Theme: dark` and `Launch number 2`. What is written is still `'dark'`, so the value did not change, `change` is not dispatched, and the third line is not printed.

Every section below uses `storage`. To try one section on its own, write this line first:

```js
const storage = application.storage;
```

## Give settings defaults

Put all the defaults in one object and write one function that reads a setting:

```js
const defaults = { theme: 'auto', pageSize: 20 };

/** @param {'theme' | 'pageSize'} key */
function setting(key) {
  return storage.get(key) ?? defaults[key];
}

console.log(setting('theme'));
storage.set('theme', 'dark');
console.log(setting('theme'));
storage.remove('theme');
console.log(setting('theme'));
```

**Result**: it prints `auto`, `dark`, `auto`, in that order. After the written value is deleted, the default is read again.

Defaults are not written into the storage, and `has('theme')` is `true` only after it has been written.

## Read a key that does not exist

[`get()`](../api/shared-preferences/get.md) on a key that was never written returns `null` and does not throw; [`has()`](../api/shared-preferences/has.md) returns `false`.

A stored `false`, `0` or `''` reads back as itself, not as `null`. So fill in defaults with `??`, not `||`: `storage.get('sound') || true` would also turn a `false` the user switched off into `true`.

## Save objects and arrays

```js
storage.set('recent', ['jacket', 'shoes']);
storage.set('profile', { name: 'Sam', level: 3, tags: ['vip'] });

const profile = /** @type {{ name: string, level: number } | null} */ (storage.get('profile'));
if (profile !== null) {
  console.log(profile.name, profile.level);
}
```

**Result**: it prints `Sam 3`.

Changing the `profile` you read out does not save anything. To save a change, `set()` the changed object again.

Arrays and objects cannot contain values such as `null`, `Date` or functions; storing throws on the spot, and the old value is unchanged. For the full rules, see [Which values can be stored](../api/shared-preferences.md#which-values-can-be-stored).

## Delete a key

```js
storage.set('draft', 'Half-written text');
storage.remove('draft');
console.log(storage.get('draft'), storage.has('draft'));
```

**Result**: it prints `null false`.

`storage.set('draft', null)` has the same effect. Deleting a key that does not exist is not an error.

To delete a batch of keys, pick them out with [`keys()`](../api/shared-preferences/keys.md) and delete them one by one:

```js
for (const key of storage.keys()) {
  if (key.startsWith('cache.')) storage.remove(key);
}
```

**Result**: all keys starting with `cache.` are deleted, and the other keys are left alone. [`clear()`](../api/shared-preferences/clear.md) deletes all the keys, including those written by other code in the app.

## Save a time

```js
storage.set('lastSync', Date.now());

const stamp = storage.get('lastSync');
if (typeof stamp === 'number') {
  console.log('Last sync:', new Date(stamp).toISOString());
}
```

**Result**: it prints the time of the last sync, for example `Last sync: 2026-12-05T08:00:00.000Z`.

## Update the UI when storage changes

When a setting is shown in several places, update them all in `change`, and the code that changes the setting only needs to `set()`:

```js
application.addEventListener('activitycreate', (e) => {
  const label = new TextView(e.activity);
  label.text = 'Font size: ' + (storage.get('fontSize') ?? 16);

  /** @param {SharedPreferencesChangeEvent} ev */
  const onChange = (ev) => {
    if (ev.key === 'fontSize' || ev.key === null) {
      label.text = 'Font size: ' + (storage.get('fontSize') ?? 16);
    }
  };
  storage.addEventListener('change', onChange);

  storage.set('fontSize', 20);
  console.log('set has returned', label.text);
  e.activity.setContentView(label);
});
```

**Result**: it first prints `set has returned Font size: 16` (when no font size was stored before). After the current stretch of code has finished, the listener runs, and the text of `label` becomes `Font size: 20`. Once it is in a page, what you see is `Font size: 20`.

- A `key` of `null` means the storage was cleared by [`clear()`](../api/shared-preferences/clear.md), in which case every key may have changed.
- Writing the same value as before does not dispatch `change`.
- When you no longer need it, remove it with `storage.removeEventListener('change', onChange)`; later changes no longer call it.

For details, see [`change`](../api/shared-preferences/change-event.md).

## See also

- [`SharedPreferences`](../api/shared-preferences.md): all the methods and events, which values can be stored, how long the data is kept
- [Read and write files](files.md): files and large chunks of data belong there
