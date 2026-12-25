---
type: reference
native: "android.view.View#setAccessibilityPaneTitle"
---

# `View`：`accessibilityPaneTitle` 属性

**`accessibilityPaneTitle`** 属性是一块浮层或面板的标题。设了标题的视图出现时，读屏（TalkBack）念这个标题，让看不见屏幕的用户知道界面上多了一块。

## 值

字符串，或者 `null`。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时也能写，放进页面时交给系统。
- 默认值：`null`，不是浮层。
- 设在浮层最外面的那个视图上。浮层后面的内容同时设 [`importantForAccessibility`](importantforaccessibility.md) 为 `'noHideDescendants'`，读屏就只在浮层里转。
- 和 [`contentDescription`](contentdescription.md) 一样，不是空串时会让 `importantForAccessibility` 是 `'auto'` 的视图成为读屏的停留点。
- 带标题的视图加进已经显示的页面时，TalkBack 念这个标题；拿掉时，TalkBack 念页面所在窗口的标题。

### 写错时

不报错。值按 `String()` 转成字符串，`null` 和 `undefined` 得到 `null`。

## 示例

```js
const page = new LinearLayout();
const content = new LinearLayout();
const sheet = new LinearLayout();
sheet.accessibilityPaneTitle = '确认付款';
page.addView(content);
page.addView(sheet);
content.importantForAccessibility = 'noHideDescendants';
console.log(sheet.accessibilityPaneTitle);
```

**结果**：控制台输出 `确认付款`。放进页面后，读屏看不到 `content` 里的东西，只看得到 `sheet` 里的。

## 对应的 Android API

`View.setAccessibilityPaneTitle(CharSequence)` 和 `getAccessibilityPaneTitle()`。

## 参见

- [`importantForAccessibility`](importantforaccessibility.md)：让读屏跳过浮层后面的内容
- [用视图拼弹窗和菜单](../../guides/overlays.md)
- [让读屏念对你的界面](../../guides/accessibility.md)
