---
type: reference
native: "android.content.res.Configuration#isNightModeActive"
---

# `Configuration`：`isNightModeActive` 属性

**`isNightModeActive`** 只读属性说系统现在是不是深色模式。

## 值

布尔值。

- 只读。给它赋值抛 `TypeError`。
- 用户在系统设置里切深色模式时，页面上派发 [`configurationchange`](../activity/configurationchange-event.md)，重新读 [`activity.configuration`](../activity/configuration.md) 拿到新值。页面不重建，还在前台。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const label = new TextView();
  label.text = '你好';
  label.paddingTop = 80;
  activity.contentView = label;

  const applyTheme = () => {
    const dark = activity.configuration.isNightModeActive;
    label.background = new ColorDrawable(dark ? '#000000' : '#ffffff');
    label.textColor = dark ? '#ffffff' : '#000000';
  };
  applyTheme();
  activity.addEventListener('configurationchange', applyTheme);
});
```

**效果**：页面的底色和字色跟着系统的深色模式切换：深色模式下黑底白字，否则白底黑字。

## 对应的 Android API

`Configuration.isNightModeActive()`。Java 是方法，这里是属性。

## 参见

- [`configurationchange`](../activity/configurationchange-event.md)
- [颜色](../colors.md)
- [`Configuration`](../configuration.md)
