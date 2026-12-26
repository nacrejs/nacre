---
type: reference
native: "android.provider.Settings#ACTION_APPLICATION_DETAILS_SETTINGS"
---

# `Application`: `openSettings()` method

The **`openSettings()`** method opens the system's app details settings page for this application.

## Syntax

```
openSettings()
```

### Parameters

None.

### Return value

`Promise<boolean>`: fulfills with `true` if the system settings page was opened, or `false` if it could not be opened (never rejects).

## Description

- Launched from the `Application` context with `FLAG_ACTIVITY_NEW_TASK`, so it can be called even when no activity exists.
- Once the settings screen covers the app, the app's activities leave the foreground (`pause`, `stop`, and [`background`](background-event.md)).

## Example

```js
const opened = await application.openSettings();
console.log(opened);
```

## Corresponding Android API

`Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null))`.
