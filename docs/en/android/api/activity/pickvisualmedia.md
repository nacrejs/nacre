---
type: reference
native: androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
---

# `Activity`: `pickVisualMedia()` method

The **`pickVisualMedia()`** method opens the system's photo picker over the activity so the user can pick photos or videos, and returns a `Promise` that fulfills with the `content://` addresses of what the user picked.

The photo picker is the system's own picking screen; it lists the photos and videos on the phone. The App doesn't need any permission: it can read what the user picked and nothing else. What comes back is an address, not the content itself. A `content://` address points to a piece of content kept by the system; read it with [`application.contentResolver.read()`](../content-resolver/read.md).

## Syntax

```
pickVisualMedia()
pickVisualMedia(options)
```

### Parameters

**`options`** <small>optional</small>

An object. When it is not passed, or is `null` or `undefined`, every member below takes its default; a member that is `undefined` takes its default.

**`options.mediaType`** <small>optional</small>

What the picker lists, a string:

| Value | Effect |
| --- | --- |
| `'imageAndVideo'` | Both photos and videos. The default |
| `'imageOnly'` | Only photos |
| `'videoOnly'` | Only videos |

When `mimeType` is given, the picker ignores `mediaType`, but a wrong value still throws `TypeError`.

**`options.mimeType`** <small>optional</small>

List only files of this one MIME type, a string such as `'image/gif'`. Defaults to `null`: list by `mediaType`. Anything other than `null` and `undefined` is converted as a string (`String()`).

**`options.maxItems`** <small>optional</small>

The most items the user can pick, an integer. It is converted with `Number()` and truncated toward zero. Defaults to 1.

- 1: single selection. The user taps one item, the picker closes and the `Promise` fulfills.
- More than 1: multiple selection. The user taps several items, then taps the picker's confirm button.
- It can't be less than 1 or more than the picker's limit. The system sets the limit; going over it throws a `RangeError` whose message gives the limit. When the phone has no system photo picker, there is no limit.

**`options.isOrderedSelection`** <small>optional</small>

With multiple selection, whether the picked items are numbered in the order the user tapped them, a boolean converted with `Boolean()`. Defaults to `false`.

- `true`: the picked items show 1, 2, 3…, and the array fulfilled is in that order.
- `false`: the picked items only show a selection mark.

**`options.defaultTab`** <small>optional</small>

Which page the picker shows when it opens, a string:

| Value | Effect |
| --- | --- |
| `'photos'` | All photos and videos. The default |
| `'albums'` | The list of albums |

**`options.accentColor`** <small>optional</small>

The picker's accent color, used for buttons and selection marks. A [color string](../colors.md) such as `'#1a73e8'`. Defaults to `null`: the system's color.

### Return value

A `Promise<string[]>` that fulfills once the user closes the picker:

- The user picked something: the address of each picked item, every one starting with `content://`. With single selection the array holds one address.
- The user closed the picker without picking (by pressing the back key, say): an empty array `[]`. This is not an error.

It rejects in these two cases, with a [`DOMException`](../dom-exception.md):

| `name` | When | `message` |
| --- | --- | --- |
| `'AbortError'` | The activity was destroyed before the user picked | `The activity was destroyed before the user picked` |
| `'NotSupportedError'` | No app on the phone can pick photos | `No app on this device can pick photos: …` |

### Exceptions

These are thrown on the spot, when it is called, and the picker doesn't open.

**`TypeError`**

- `options` is not an object: `Failed to execute 'pickVisualMedia' on 'Activity': options must be an object, got 5` (after `got` comes the value passed)
- `mediaType` is not one of the three values above: `Failed to execute 'pickVisualMedia' on 'Activity': mediaType has no value "pictures"; expected one of: imageAndVideo / imageOnly / videoOnly`
- `mimeType` is the empty string: `Failed to execute 'pickVisualMedia' on 'Activity': mimeType is empty`
- `maxItems` doesn't convert to a finite number: `Failed to execute 'pickVisualMedia' on 'Activity': maxItems: expected a finite number, got "many"`
- `defaultTab` is not one of the two values above: `Failed to execute 'pickVisualMedia' on 'Activity': defaultTab has no value "recent"; expected one of: photos / albums`
- `accentColor` is not a color: `Failed to execute 'pickVisualMedia' on 'Activity': accentColor: "#GGG" is not a valid color`

**`RangeError`**

- `maxItems` is less than 1: `Failed to execute 'pickVisualMedia' on 'Activity': maxItems must be at least 1, got 0`
- `maxItems` is over the picker's limit: `Failed to execute 'pickVisualMedia' on 'Activity': maxItems must be at most <limit> (the picker's limit), got <maxItems>`

**`DOMException`**

- The activity is already destroyed, `InvalidStateError`: `Failed to execute 'pickVisualMedia' on 'Activity': the activity has been destroyed`
- A picker opened on this activity hasn't closed yet, `InvalidStateError`: `Failed to execute 'pickVisualMedia' on 'Activity': a picker opened on this activity is still waiting for the user`. One activity has one picker open at a time; call again once the previous `Promise` has fulfilled or rejected.

## Description

- Read the addresses that come back with [`read()`](../content-resolver/read.md), which gives a [`Blob`](../blob.md). For an image, decode it with [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) and show it.
- The App can read these addresses until its process ends. To read them again after the App is next opened, call [`takePersistableUriPermission()`](../content-resolver/takepersistableuripermission.md) first, or save the content into the App's own files.
- When the phone has no system photo picker (Android 11 and 12 without the system update that adds it), another picking screen opens, such as the system's file chooser.
- If the system ends the App's process while the picker is open, the result is lost, and when the user comes back to the App it starts over from `main.js`.

## Examples

### Let the user pick one photo

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView();
  button.text = 'Pick a photo';
  button.textSize = 24;
  button.paddingTop = 80;
  button.paddingStart = 24;
  button.addEventListener('click', async () => {
    const uris = await activity.pickVisualMedia({ mediaType: 'imageOnly' });
    if (uris.length === 0) {
      console.log('Nothing picked');
      return;
    }
    const blob = await application.contentResolver.read(uris[0]);
    console.log('Picked one', blob.type, blob.size);
  });
  activity.contentView = button;
});
```

**Effect**

- Tapping "Pick a photo" opens the system's photo picker over the activity.
- Tapping one of the photos closes the picker, and the console prints `Picked one`, the photo's MIME type and its size in bytes.
- Closing the picker with the back key without picking prints `Nothing picked`.

### Pick several at once

```js
const activity = application.activities[0];
if (activity !== undefined) {
  activity.pickVisualMedia({ maxItems: 5, isOrderedSelection: true }).then((uris) => {
    console.log('Picked ' + uris.length + ' items');
  });
}
```

**Effect**: the picker opens; the user can pick up to 5 items, numbered in the order tapped. After the user taps the confirm button, the console prints how many were picked.

## Corresponding Android API

AndroidX's `ActivityResultContracts.PickVisualMedia` (single selection) and `PickMultipleVisualMedia` (multiple selection): register with `registerForActivityResult()`, receive the result in the callback, and open it with `launcher.launch(request)`. In JS it is one method and one `Promise`, with nothing to register.

| Java | JS |
| --- | --- |
| `registerForActivityResult(new PickVisualMedia(), callback)`, `launcher.launch(request)` | `await activity.pickVisualMedia()` |
| `new PickMultipleVisualMedia(maxItems)` | `pickVisualMedia({ maxItems })` with `maxItems` greater than 1 |
| `PickVisualMediaRequest.Builder().setMediaType(PickVisualMedia.ImageOnly.INSTANCE)` | `{ mediaType: 'imageOnly' }` |
| `setMediaType(new PickVisualMedia.SingleMimeType("image/gif"))` | `{ mimeType: 'image/gif' }` |
| `setOrderedSelection(true)` | `{ isOrderedSelection: true }` |
| `setDefaultTab(PickVisualMedia.DefaultTab.AlbumsTab.INSTANCE)` | `{ defaultTab: 'albums' }` |
| `setAccentColor(0xFF1A73E8L)` | `{ accentColor: '#1a73e8' }` |

Java's single-selection callback receives one `Uri`, or `null` when the user picked nothing; in JS it always fulfills with an array, `[]` when nothing was picked. Java's addresses are `Uri` objects; here they are strings.

## See also

- [Letting the user pick photos, saving images to the gallery](../../guides/photos.md)
- [`read()`](../content-resolver/read.md): read what was picked
- [`takePersistableUriPermission()`](../content-resolver/takepersistableuripermission.md): keep reading a picked address after the App is next opened
- [`AImageDecoder`](../a-image-decoder.md): decode an image that was read
- [`Activity`](../activity.md)
