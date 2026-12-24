---
type: reference
native: UNNotificationSettings.alertSetting
---

# `UNNotificationSettings`: `alertSetting` property

The **`alertSetting`** property indicates the master switch for showing notifications: whether banners, the lock screen, and Notification Center taken together are currently on.

## Value

A string, one of the three states (see [Three states](../un-notification-settings.md#three-states)): `'enabled'` (on), `'disabled'` (off), `'notSupported'` (this app doesn't have this setting: it was never requested, or the device doesn't support it).

- Read-only. Assigning to it throws `TypeError`: `alertSetting is read-only`.
- This is a snapshot from the moment the settings were fetched. If the user later changes it in the system Settings app, this value doesn't change; there is no event when settings change either. Call `getNotificationSettings()` again when the user returns to the app (the `active` event on `application`).
- Corresponds to `'alert'` when requesting authorization.
- Verified to return `'enabled'` after authorization on a real device (iPhone 14, iOS 27.2.1); values before authorization or after toggling in system Settings remain **not verified on a device**.

## Examples

```js
const center = UNUserNotificationCenter.currentNotificationCenter();
const settings = await center.getNotificationSettings();
console.log(settings.alertSetting === 'enabled' ? 'On' : 'Off');
```

**Effect**: It prints `On` when this setting is on, otherwise `Off` (verified to return `'enabled'` and print `On` after authorization on a real iPhone 14, iOS 27.2.1; other states and system Settings toggle effects remain **not verified on a device**).

## Corresponding iOS API

`UNNotificationSettings.alertSetting`. `UNNotificationSettingEnabled` is written `'enabled'`, and the rest likewise.

## See also

- [`getNotificationSettings()`](../un-user-notification-center/getnotificationsettings.md): fetching the settings
- This class belongs to the `@nacrejs/user-notifications` package; for installation, see [Install first](../un-user-notification-center.md#installation)
