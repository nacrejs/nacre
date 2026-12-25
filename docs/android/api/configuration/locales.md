---
type: reference
native: "android.content.res.Configuration#getLocales"
---

# `Configuration`：`locales` 属性

**`locales`** 只读属性是用户在系统设置里选的语言，按优先顺序排，最想用的排第一。

## 值

字符串的数组，每一项是 BCP 47 写法的语言标签，比如 `'zh-Hans-CN'`、`'en-US'`。

- 只读。给它赋值抛 `TypeError`。
- 数组是冻结的，不能往里加、删、改。
- 在 Pixel 6（Android 17，语言设为简体中文）上是 `['zh-Hans-CN']`。
- 用户在系统设置里改语言时它会变，页面上派发 [`configurationchange`](../activity/configurationchange-event.md)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const first = e.activity.configuration.locales[0] ?? 'en';
  const greeting = first.startsWith('zh') ? '你好' : 'Hello';
  console.log(greeting);
});
```

**效果**：系统语言是中文时输出 `你好`，否则输出 `Hello`。

## 对应的 Android API

`Configuration.getLocales()`，Java 得到一个 `LocaleList`；这里是 `LocaleList.toLanguageTags()` 拆开的字符串数组。

## 参见

- [`layoutDirection`](layoutdirection.md)
- [`Configuration`](../configuration.md)
