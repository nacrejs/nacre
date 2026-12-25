---
type: reference
native: androidx.activity.result.contract.ActivityResultContracts.TakePicture
---

# `Activity`: `takePicture()` method

The **`takePicture()`** method opens the system camera app over the activity to capture a single photo into an app sandbox file, returning a `Promise` that fulfills with the file path or `null` when cancelled.

By default, you do not need to declare `android.permission.CAMERA` in `nacre.config.json`: Android allows delegating capture directly to the system camera app. If your app declares `android.permission.CAMERA` in its manifest, Android requires the runtime permission to be granted first, or `takePicture()` rejects with `NotAllowedError`.

## Syntax

```
takePicture()
takePicture(options)
```

### Parameters

**`options`** <small>optional</small>

An object (`null` or `undefined` uses defaults).

**`options.path`** <small>optional</small>

An absolute file path inside the app's shareable sandbox directories (`files`, `cache`, `externalFiles`, or `externalCache`; the parent directory must exist and the target cannot be a directory). When omitted, `null`, or `undefined`, the runtime creates a temporary `.jpg` file under `cache`.

### Return value

`Promise<string | null>`:

- User captures and confirms: fulfills with the written file path string (ready for [`application.fileSystem`](../file-system.md), [`AImageDecoder`](../a-image-decoder.md), or [`share()`](share.md)).
- User cancels: cleans up any placeholder file created for this call and fulfills with `null`.

Rejects with a [`DOMException`](../dom-exception.md) in the following cases:

| `name` | When | `message` |
| --- | --- | --- |
| `'NotAllowedError'` | `android.permission.CAMERA` is declared in the manifest without runtime grant, or the system denied access | `takePicture: …` |
| `'InvalidAccessError'` | `options.path` is outside shareable sandbox roots, is a directory, or is not writable | `takePicture: …` |
| `'NotFoundError'` | The parent directory of `options.path` does not exist | `takePicture: …` |
| `'AbortError'` | The activity is destroyed before capture finishes (any newly created placeholder file is deleted) | `The activity was destroyed before the user took a picture` |
| `'NotSupportedError'` | No camera app is available on the device | `takePicture: …` |
| `'OperationError'` | Creating the output file or launching the camera failed | `takePicture: …` |

### Exceptions

Thrown synchronously before opening the camera:

**`TypeError`**

- Receiver is not a valid `Activity`: `Failed to execute 'takePicture' on 'Activity': Illegal invocation`
- `options` is not an object or is an array: `Failed to execute 'takePicture' on 'Activity': options must be an object, got …`
- `options.path` is empty, not a string, or does not start with `/`: `Failed to execute 'takePicture' on 'Activity': options.path must be …`

**`DOMException`**

- The activity has been destroyed (`InvalidStateError`): `Failed to execute 'takePicture' on 'Activity': the activity has been destroyed`
- Another camera capture on this activity is still waiting for the user (`InvalidStateError`): `Failed to execute 'takePicture' on 'Activity': a camera capture opened on this activity is still waiting for the user`

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView();
  button.text = 'Take a photo';
  button.textSize = 24;
  button.paddingTop = 80;
  button.paddingStart = 24;
  button.addEventListener('click', async () => {
    const path = await activity.takePicture();
    if (path === null) {
      console.log('Camera cancelled');
      return;
    }
    const stat = await application.fileSystem.stat(path);
    console.log('Saved photo at', path, stat.size);
  });
  activity.contentView = button;
});
```

**Effect**: tapping the button opens the system camera; cancelling returns `null` and deletes the placeholder file; confirming prints the saved path and byte size.

## Corresponding Android API

AndroidX `ActivityResultContracts.TakePicture` paired with the runtime's built-in `FileProvider` mapping the sandbox file path to a writable `content://` URI.

## See also

- [`pickVisualMedia()`](pickvisualmedia.md): pick photos or videos from the gallery
- [`requestPermissions()`](requestpermissions.md): request runtime `CAMERA` permission when declared
- [`FileSystem`](../file-system.md): read the captured image file
