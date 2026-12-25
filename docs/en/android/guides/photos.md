# Letting the user pick photos, saving images to the gallery

This guide covers three things: letting the user pick photos with the system's photo picker, saving images the App made into the gallery, and letting the App still read a photo the user picked the next time it opens. It uses [`Activity`](../api/activity.md)'s [`pickVisualMedia()`](../api/activity/pickvisualmedia.md), the read and write methods of [`ContentResolver`](../api/content-resolver.md) ([`application.contentResolver`](../api/application/contentresolver.md)), and [`MediaStore`](../api/media-store.md), which gives the gallery's addresses and column names.

Photos and videos on the phone live in shared storage: the part of storage every App on the phone can see, separate from each App's own storage ([`application.fileSystem`](../api/file-system.md)). The system's media library keeps a record of the files in shared storage, and a gallery App shows the images in the media library. An App doesn't read or write these files by file path. It uses addresses starting with `content://`: an address points to content the system keeps, and you hand it to `application.contentResolver` to read or write.

## Recommended approach

- **Pick photos with `pickVisualMedia()`; don't request a permission to read photos.** The photo picker is the system's interface. The App can read only what the user picked, and it doesn't need any permission.
- **Save an image in three steps: `insert()`, `write()`, `update()`.** First add a row with `IS_PENDING` set to 1, then write the content, and finally change `IS_PENDING` to 0. Until it is 0, other Apps can't see the file, so a half-written image never shows up in the gallery. Saving the App's own files needs no permission.
- **Save into the collection on the phone's built-in storage**: `MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)`. Set the directory to `'Pictures/<the App's name>'` so the images the App saves are all in one directory.
- **If writing fails, delete that row.** Don't leave a file with incomplete content in the gallery.
- **If the App needs the user's photo the next time it opens, keep the grant.** An address the picker returns can be read only in this run of the process. Call `takePersistableUriPermission()` to keep the read grant, then save the address in [`application.storage`](../api/shared-preferences.md).

## The first example

Starting from a blank App: a line reading "Pick a photo" on the page, and an area below it that shows the picked photo.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';

  const button = new TextView();
  button.text = 'Pick a photo';
  button.textSize = 20;
  button.paddingStart = 16;
  button.paddingTop = 16;
  button.paddingBottom = 16;

  const photo = new ImageView();
  photo.layout = { width: 'matchParent', height: 300 };
  photo.scaleType = 'centerCrop';

  page.addView(button);
  page.addView(photo);
  activity.contentView = page;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    page.paddingTop = insets.systemBars.top;
  });

  button.addEventListener('click', async () => {
    // 1. Open the photo picker, listing only photos
    const uris = await activity.pickVisualMedia({ mediaType: 'imageOnly' });
    // 2. The user closed it without picking: the array is empty
    const uri = uris[0];
    if (uri === undefined) return;
    // 3. Read the content at the address
    const blob = await application.contentResolver.read(uri);
    // 4. Photos are usually large; decode at 1/4 of the width and height
    const bitmap = await AImageDecoder.decodeBitmap(blob, { targetSampleSize: 4 });
    photo.drawable = new BitmapDrawable(bitmap);
  });
});
```

**Effect**

- Below the status bar is "Pick a photo", and below that is a blank area that fills the width and is 300 dp tall.
- Tapping "Pick a photo" opens the system's photo picker over the page, listing only photos.
- Tapping a photo closes the picker, and the photo fills the area below.
- Closing the picker with the back key without picking leaves the page unchanged.

To decode a large photo at the size it is displayed, see [Showing images](images.md#decoding-to-the-displayed-size).

The sections below keep using `activity` and `resolver`. To try a section on its own, write these lines first, then that section's code:

```js
const activity = application.activities[0];
if (activity === undefined) throw new Error('No activity yet');
const resolver = application.contentResolver;
```

## The user closed it without picking

When the user closes the picker with the back key or some other way, `pickVisualMedia()` fulfills with an empty array `[]`. That isn't an error, and the `Promise` isn't rejected.

```js
async function pickOne() {
  const uris = await activity.pickVisualMedia();
  console.log(uris.length === 0 ? 'Nothing picked' : 'Picked ' + uris[0]);
}
pickOne();
```

**Effect**: when one item is picked, it logs `Picked` and its address; when the picker is closed without picking, it logs `Nothing picked`.

Only one picker can be open on a page at a time. Calling it again while the previous one is still open throws `InvalidStateError` right away. Make the button ignore taps while it waits for a result, or call it again only after the previous `Promise` has settled.

## Picking several at once

When `maxItems` is greater than 1, the picker allows several picks:

```js
async function pickSeveral() {
  const uris = await activity.pickVisualMedia({ maxItems: 9, isOrderedSelection: true });
  for (const uri of uris) {
    const blob = await resolver.read(uri);
    console.log(uri, blob.size);
  }
}
pickSeveral();
```

**Effect**: the user can pick up to 9 items, numbered in the order they were tapped. After the confirm button is tapped, it logs one line per item with the address and the size in bytes.

`maxItems` can't exceed the picker's limit. The system sets the limit; going over it throws `RangeError` right away, and the error message states the limit.

## Picking only videos, or only one format

```js
async function pickVideo() {
  const videos = await activity.pickVisualMedia({ mediaType: 'videoOnly' });
  const gifs = await activity.pickVisualMedia({ mimeType: 'image/gif' });
  console.log(videos.length, gifs.length);
}
pickVideo();
```

**Effect**: the first picker lists only videos, and the second lists only animated GIFs. After the user picks one item in each, it logs `1 1`.

When `mimeType` is given, the picker ignores `mediaType`.

## Using the photo again the next time the App opens

An address the picker returns can be read only in this run of the process. If the user picked an avatar and the App has to show it again the next time it opens, keep the read grant and save the address:

```js
async function chooseAvatar() {
  const uris = await activity.pickVisualMedia({ mediaType: 'imageOnly' });
  const uri = uris[0];
  if (uri === undefined) return;
  resolver.takePersistableUriPermission(uri);
  application.storage.set('avatar', uri);
}
chooseAvatar();
```

The next time the App opens, check that the grant is still there before reading:

```js
async function loadAvatar() {
  const uri = application.storage.get('avatar');
  if (typeof uri !== 'string') return null;
  const kept = resolver.persistedUriPermissions.some((p) => p.uri === uri && p.isReadPermission);
  if (!kept) return null;
  return AImageDecoder.decodeBitmap(await resolver.read(uri), { targetSampleSize: 4 });
}
loadAvatar().then((bitmap) => console.log(bitmap === null ? 'No avatar' : bitmap.width));
```

**Effect**: if the user has picked an avatar, after the App reopens it logs the decoded width in pixels; if not, it logs `No avatar`.

- When the user changes the avatar, first release the old address's grant with [`releasePersistableUriPermission()`](../api/content-resolver/releasepersistableuripermission.md), then keep the new one.
- After the user deletes the photo in the gallery, `read()` is rejected. Before reading, have a path that treats "can't read it" as "no avatar".

Another approach is to copy the picked photo into the App's own files:

```js
async function copyAvatar() {
  const uris = await activity.pickVisualMedia({ mediaType: 'imageOnly' });
  const uri = uris[0];
  if (uri === undefined) return;
  const blob = await resolver.read(uri);
  await application.fileSystem.writeBytes(application.fileSystem.files + '/avatar', blob);
}
copyAvatar();
```

**Effect**: the picked photo is saved as the App's own file `files/avatar`, to be read later with `application.fileSystem`.

A copy isn't affected when the user deletes or edits the photo in the gallery, at the cost of taking up storage a second time.

## Saving an image to the gallery

Saving an image the App drew or downloaded into the gallery takes three steps:

```js
async function saveToGallery() {
  // A 256 × 256 pixel image, encoded as PNG
  const bitmap = Bitmap.createBitmap({ width: 256, height: 256 });
  bitmap.eraseColor('#2196f3');
  const png = await bitmap.compress({ format: 'png' });

  const columns = MediaStore.MediaColumns;
  // 1. Add a row to the images collection on the phone's built-in storage, marked "being written" first
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'poster.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.RELATIVE_PATH]: 'Pictures/MyApp',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return null;
  // 2. Write the content
  await resolver.write(uri, png);
  // 3. Done writing; let other Apps see it
  await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  return uri;
}
saveToGallery().then((uri) => console.log('Saved', uri));
```

**Effect**: the console logs `Saved` and the new image's address, which starts with `content://media/`. A 256 × 256 pixel blue square is saved in the `Pictures/MyApp` directory of shared storage.

- No permission is requested, and no dialog appears.
- Keep the address `insert()` fulfills with: you use it to change or delete this image later.
- For a downloaded image, hand the `Blob` from `fetch()` straight to `write()`; there's no need to decode it.

## When writing fails halfway

When `write()` is rejected (for example because storage is full, with `name` `'QuotaExceededError'`), delete the row `insert()` added:

```js
async function saveSafely(/** @type {Blob} */ png) {
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'poster.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return null;
  try {
    await resolver.write(uri, png);
    await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  } catch (err) {
    await resolver.delete(uri);
    throw err;
  }
  return uri;
}
```

**Effect**: when the write succeeds, it fulfills with the new image's address; when the write fails, the row is deleted and the `Promise` is rejected with the original error.

## Deleting an image the App saved

```js
async function removeSaved(/** @type {string} */ uri) {
  const deleted = await resolver.delete(uri);
  console.log('Deleted', deleted);
}
```

**Effect**: given the address `saveToGallery()` fulfilled with, it logs `Deleted 1`, and the image's file is gone too.

- Deleting an image the App saved needs no permission, and no dialog appears.
- Using the address again after deleting: `read()` is rejected with `NotFoundError`, and `update()` is rejected with `NotAllowedError`.

## What you get when something goes wrong

`insert()`, `update()`, `delete()` and `write()` return a `Promise` that is rejected on error. The error is a [`DOMException`](../api/dom-exception.md); check its `name`:

| `name` | When |
| --- | --- |
| `'NotAllowedError'` | The App isn't allowed to do this: the row has already been deleted, or the App is changing or deleting a file another App saved |
| `'NotFoundError'` | There is nothing at the address |
| `'QuotaExceededError'` | The phone's storage is full |
| `'OperationError'` | Any other reason, such as a column value the system doesn't accept |

When an argument is wrong (an empty column name, a value that is a function, `write()` content that isn't bytes), the `Promise` is rejected with `TypeError`. When `pickVisualMedia()`'s options are wrong, it throws right away; see its [reference page](../api/activity/pickvisualmedia.md#exceptions).

## See also

- [`pickVisualMedia()`](../api/activity/pickvisualmedia.md): open the photo picker
- [`ContentResolver`](../api/content-resolver.md): read and write content by address
- [`MediaStore`](../api/media-store.md): the gallery's addresses and column names
- [Showing images](images.md): decode and display a photo you read
- [Read and write files](files.md): the App's own files
