---
type: reference
native: "android.view.View#setStateDescription"
---

# `View`：`stateDescription` 属性

**`stateDescription`** 属性是读屏（TalkBack）念在名字后面的**状态**：「已开启」「第 1 项，共 3 项」这类会变的信息。

## 值

字符串，或者 `null`。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时也能写，放进页面时交给系统。
- 默认值：`null`，没有状态。
- 状态变了要自己写新的值，它不会跟着界面变。
- 和 [`contentDescription`](contentdescription.md) 一样，不是空串时会让 [`importantForAccessibility`](importantforaccessibility.md) 是 `'auto'` 的视图成为读屏的停留点。
- TalkBack 把状态念在名字前面，比如「百分之六十，音量」。

### 写错时

不报错。值按 `String()` 转成字符串，`null` 和 `undefined` 得到 `null`。

## 示例

```js
const wifi = new TextView();
wifi.text = '无线网络';
let on = true;
wifi.stateDescription = '已开启';
wifi.addEventListener('click', () => {
  on = !on;
  wifi.stateDescription = on ? '已开启' : '已关闭';
});
console.log(wifi.stateDescription);
```

**结果**：控制台输出 `已开启`。放进页面后，读屏念「已开启，无线网络」；点一下之后念的状态变成「已关闭」。

## 对应的 Android API

`View.setStateDescription(CharSequence)` 和 `getStateDescription()`。

## 参见

- [`contentDescription`](contentdescription.md)：名字
- [让读屏念对你的界面](../../guides/accessibility.md)
