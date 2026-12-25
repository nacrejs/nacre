---
type: reference
native: "android.content.res.Configuration#getLayoutDirection"
---

# `Configuration`：`layoutDirection` 属性

**`layoutDirection`** 只读属性是按用户的语言，文字和界面从哪边往哪边排。

## 值

字符串：

| 值 | 含义 |
| --- | --- |
| `'ltr'` | 从左往右，比如中文、英文 |
| `'rtl'` | 从右往左，比如阿拉伯文、希伯来文 |

- 只读。给它赋值抛 `TypeError`。
- 在 Pixel 6（Android 17，语言设为简体中文）上是 `'ltr'`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const rtl = e.activity.configuration.layoutDirection === 'rtl';
  console.log(rtl ? '返回箭头放右边' : '返回箭头放左边');
});
```

**效果**：系统语言是中文时输出 `返回箭头放左边`。

## 对应的 Android API

`Configuration.getLayoutDirection()`。Java 是整数常量：`View.LAYOUT_DIRECTION_LTR` 写成 `'ltr'`，`View.LAYOUT_DIRECTION_RTL` 写成 `'rtl'`。

## 参见

- [`locales`](locales.md)
- [`Configuration`](../configuration.md)
