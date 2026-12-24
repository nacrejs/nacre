---
type: reference
native: UNNotificationSettings.showPreviewsSetting
---

# `UNNotificationSettings`: `showPreviewsSetting` property

The **`showPreviewsSetting`** property indicates when the content of notifications is shown.

## Value

A string, one of these three:

| Value | Meaning |
| --- | --- |
| `'always'` | Always shown |
| `'whenAuthenticated'` | Shown only after the phone is unlocked |
| `'never'` | Never shown; only "Notification" is shown |

- Read-only. Assigning to it throws `TypeError`: `showPreviewsSetting is read-only`.
- Chosen by the user in the system Settings app. This is a snapshot from the moment the settings were fetched; after the user changes it, call `getNotificationSettings()` again.
- Verified to return `'whenAuthenticated'` after authorization on a real device (iPhone 14, iOS 27.2.1); values in other situations or after changing system Settings remain **not verified on a device**.

## Examples

```js
const center = UNUserNotificationCenter.currentNotificationCenter();
const settings = await center.getNotificationSettings();
if (settings.showPreviewsSetting !== 'always') {
  console.log('The notification body may not be visible on the lock screen');
}
```

**Effect**: When the user has set it to show only after unlocking, or never, it prints this line (verified to return `'whenAuthenticated'` and print this line after authorization on a real iPhone 14, iOS 27.2.1; other values and system Settings toggle effects remain **not verified on a device**).

## Corresponding iOS API

`UNNotificationSettings.showPreviewsSetting`. `UNShowPreviewsSettingWhenAuthenticated` is written `'whenAuthenticated'`, and the rest likewise.

## See also

- [`getNotificationSettings()`](../un-user-notification-center/getnotificationsettings.md)
- This class belongs to the `@nacrejs/user-notifications` package; for installation, see [Install first](../un-user-notification-center.md#installation)
