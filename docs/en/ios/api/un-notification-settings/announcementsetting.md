---
type: reference
native: UNNotificationSettings.announcementSetting
---

# `UNNotificationSettings`: `announcementSetting` property

The **`announcementSetting`** property indicates whether the setting for having Siri read notifications aloud is currently on.

## Value

A string, one of the three states (see [Three states](../un-notification-settings.md#three-states)): `'enabled'` (on), `'disabled'` (off), `'notSupported'` (this app doesn't have this setting: it was never requested, or the device doesn't support it).

- Read-only. Assigning to it throws `TypeError`: `announcementSetting is read-only`.
- This is a snapshot from the moment the settings were fetched. If the user later changes it in the system Settings app, this value doesn't change; there is no event when settings change either. Call `getNotificationSettings()` again when the user returns to the app (the `active` event on `application`).

## Examples

```js
const center = UNUserNotificationCenter.currentNotificationCenter();
const settings = await center.getNotificationSettings();
console.log(settings.announcementSetting === 'enabled' ? 'On' : 'Off');
```

**Effect**: It prints `On` when this setting is on, otherwise `Off`.

## Corresponding iOS API

`UNNotificationSettings.announcementSetting`. `UNNotificationSettingEnabled` is written `'enabled'`, and the rest likewise.

## See also

- [`getNotificationSettings()`](../un-user-notification-center/getnotificationsettings.md): fetching the settings
- This class belongs to the `@nacrejs/user-notifications` package; for installation, see [Install first](../un-user-notification-center.md#installation)
