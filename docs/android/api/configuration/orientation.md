---
type: reference
native: "android.content.res.Configuration#orientation"
---

# `Configuration`：`orientation` 属性

**`orientation`** 只读属性是屏幕朝向：竖着还是横着。

## 值

字符串或 `null`：

| 值 | 含义 |
| --- | --- |
| `'portrait'` | 竖屏 |
| `'landscape'` | 横屏 |
| `null` | 系统没有给出朝向 |

- 只读。给它赋值抛 `TypeError`。
- 是读 [`activity.configuration`](../activity/configuration.md) 那一刻的值。转屏之后页面上派发 [`configurationchange`](../activity/configurationchange-event.md)，重新读 `activity.configuration` 才拿得到新的朝向。
- 在 Pixel 6（Android 17）上竖着拿，是 `'portrait'`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('configurationchange', () => {
    console.log('朝向', activity.configuration.orientation);
  });
});
```

**效果**：把手机横过来时输出 `朝向 landscape`。

## 对应的 Android API

`Configuration.orientation`。Java 是整数常量：`ORIENTATION_PORTRAIT` 写成 `'portrait'`，`ORIENTATION_LANDSCAPE` 写成 `'landscape'`，`ORIENTATION_UNDEFINED` 写成 `null`。

## 参见

- [`screenWidth`](screenwidth.md)、[`screenHeight`](screenheight.md)
- [`Configuration`](../configuration.md)
