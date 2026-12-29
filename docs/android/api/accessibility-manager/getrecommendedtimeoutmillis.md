---
type: reference
native: "android.view.accessibility.AccessibilityManager#getRecommendedTimeoutMillis"
---

# `AccessibilityManager`：`getRecommendedTimeoutMillis()` 方法

**`getRecommendedTimeoutMillis()`** 方法返回一块会自己消失的界面（几秒后自动收起的提示条、自动隐藏的播放控制栏）该在屏幕上留多久。用户在无障碍设置里调过「操作等待时间」时，返回的时长比你给的长；没调过时原样返回你给的时长。

## 语法

```
getRecommendedTimeoutMillis(originalTimeout, uiContentFlags)
```

### 参数

**`originalTimeout`**

你原本打算留多久，单位毫秒，0 到 2147483647。照 `Number()` 转换后向零取整，`'2500.9'` 当成 2500。

**`uiContentFlags`**

这块界面里有什么，一个数组，每项是下面的一个名字。可以是空数组。

| 名字 | 意思 |
| --- | --- |
| `'icons'` | 有图标 |
| `'text'` | 有文字 |
| `'controls'` | 有用户能点的按钮这类控件 |

### 返回值

一个整数，单位毫秒：这块界面该留多久。

- 用户没调过「操作等待时间」时，返回 `originalTimeout`。
- 系统给有控件的界面和没有控件的界面各存一个时长。在 Pixel 6（Android 17）上，把有控件的设成 30000 毫秒、没有控件的设成 60000 毫秒，传 5000 时：`['controls']` 返回 30000；`['text']`、`['icons']` 返回 60000；`['text', 'controls']` 返回 60000。

不是视图的方法，任何时候都能调，不用等页面。

### 异常

**`TypeError`**

- 少传了参数：`getRecommendedTimeoutMillis: 2 arguments required, but only 1 present`。
- `originalTimeout` 转出来不是有限数：`getRecommendedTimeoutMillis: originalTimeout: expected a finite number, got NaN`。
- `uiContentFlags` 不是数组：`getRecommendedTimeoutMillis: uiContentFlags must be an array of content names, got "text"`。
- 数组里有不认识的名字：`getRecommendedTimeoutMillis: invalid value "images"`。

**`RangeError`**

`originalTimeout` 小于 0 或大于 2147483647：`getRecommendedTimeoutMillis: originalTimeout must be between 0 and 2147483647, got -1`。

## 示例

### 提示条留多久

```js
const manager = application.accessibilityManager;
const ms = manager.getRecommendedTimeoutMillis(3000, ['text']);
console.log(ms);
setTimeout(() => {
  console.log('收起提示条');
}, ms);
```

**结果**：用户没调过「操作等待时间」时，控制台输出 `3000`，3 秒后输出 `收起提示条`。

### 写错时

```js
const manager = application.accessibilityManager;
try {
  // @ts-expect-error 'images' 不是内容的名字
  manager.getRecommendedTimeoutMillis(3000, ['images']);
} catch (e) {
  console.log(e instanceof TypeError);
}
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`AccessibilityManager.getRecommendedTimeoutMillis(int originalTimeout, int uiContentFlags)`。Java 的 `uiContentFlags` 是 `FLAG_CONTENT_ICONS`、`FLAG_CONTENT_TEXT`、`FLAG_CONTENT_CONTROLS` 按位或起来的整数，JS 里是名字的数组：`FLAG_CONTENT_TEXT | FLAG_CONTENT_CONTROLS` 写成 `['text', 'controls']`。

## 参见

- [`AccessibilityManager`](../accessibility-manager.md)
- [让读屏念对你的界面](../../guides/accessibility.md#会自己消失的界面留久一点)
