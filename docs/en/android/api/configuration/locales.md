---
type: reference
native: "android.content.res.Configuration#getLocales"
---

# `Configuration`: `locales` property

The read-only **`locales`** property is the languages the user chose in the system settings, in order of priority, the most preferred first.

## Value

An array of strings, each a language tag in BCP 47 form, such as `'zh-Hans-CN'` or `'en-US'`.

- Read-only. Assigning to it throws `TypeError`.
- The array is frozen; you can't add, delete, or change items in it.
- On a Pixel 6 (Android 17, language set to Simplified Chinese) it is `['zh-Hans-CN']`.
- It changes when the user changes the language in the system settings, and [`configurationchange`](../activity/configurationchange-event.md) is dispatched on the activity.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const first = e.activity.configuration.locales[0] ?? 'en';
  const greeting = first.startsWith('zh') ? '你好' : 'Hello';
  console.log(greeting);
});
```

**Effect**: When the system language is Chinese it prints `你好`; otherwise it prints `Hello`.

## Corresponding Android API

`Configuration.getLocales()`; in Java you get a `LocaleList`. Here it is the array of strings that `LocaleList.toLanguageTags()` splits into.

## See also

- [`layoutDirection`](layoutdirection.md)
- [`Configuration`](../configuration.md)
