---
type: reference
native: "android.view.View#setTooltipText"
---

# `View`：`tooltipText` 属性

**`tooltipText`** 属性是一行提示文字：用户长按视图，或者用鼠标指着它时，系统在旁边显示这行字。视图没有名字（[`contentDescription`](contentdescription.md)）时，读屏（TalkBack）念这行字。

## 值

字符串，或者 `null`。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时也能写，放进页面时交给系统。
- 默认值：`null`，没有提示。
- 读屏把它念在最后，念完别的停一下再念。

### 写错时

不报错。值按 `String()` 转成字符串，`null` 和 `undefined` 得到 `null`。

## 示例

```js
const share = new ImageView();
share.layout = { width: 48, height: 48 };
share.tooltipText = '分享';
console.log(share.tooltipText);
```

**结果**：控制台输出 `分享`。放进页面后，长按这个图标时旁边显示「分享」。

## 对应的 Android API

`View.setTooltipText(CharSequence)` 和 `getTooltipText()`。

## 参见

- [`contentDescription`](contentdescription.md)：读屏念的名字
