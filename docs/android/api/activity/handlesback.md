---
type: reference
native: "androidx.activity.OnBackPressedCallback#setEnabled"
---

# `Activity`：`handlesBack` 属性

**`handlesBack`** 属性决定这个页面的返回键和返回手势由 JS 处理，还是交给系统。

返回手势是从屏幕左边或右边的边缘往里滑。返回键是三键导航条上的返回按钮。

## 值

布尔值。默认 `false`。

- **可读**：读到的是写进去的值。
- **可写**：按真假值转换。`'false'` 得到 `true`，`0` 和 `null` 得到 `false`。
- **`false`**：系统按它自己的方式返回，页面上不派发返回的事件。
- **`true`**：系统不返回，改成在页面上派发 [`backstart`](backstart-event.md)、[`backprogress`](backprogress-event.md)、[`back`](back-event.md)、[`backcancel`](backcancel-event.md)，JS 在回调里自己决定做什么：关掉浮层、退回上一屏、什么都不做。
- **提前设好。** 系统在用户开始滑之前就要知道这个页面接不接返回，好决定播哪种返回动画。返回的事件都不能取消：接不接返回，由返回之前这个属性的值决定。
- 只有 JS 改它，所以没有变化事件。

`false` 时系统怎么返回：

| 页面是怎么打开的 | 按返回、滑返回之后 |
| --- | --- |
| 在电脑上用 adb 启动 | 页面结束：`application` 上派发 [`activitydestroy`](../application/activitydestroy-event.md)。进程还在，再打开 App 是一个新页面，`main.js` 不再执行 |
| 用户从桌面点图标打开（Android 12 起） | App 退到后台，页面不结束 |

### 页面销毁之后

照样读写，不再起作用。

## 示例

### 页面上有浮层时，返回先关浮层

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();
  const sheet = new TextView();
  sheet.text = '浮层';
  sheet.paddingTop = 80;
  activity.contentView = root;

  const openSheet = () => {
    root.addView(sheet);
    activity.handlesBack = true;
  };
  const closeSheet = () => {
    root.removeView(sheet);
    activity.handlesBack = false;
  };

  activity.addEventListener('back', closeSheet);
  openSheet();
});
```

**效果**：页面显示时浮层在上面。按一次返回，浮层关掉，App 不离开；再按一次返回，系统按它自己的方式返回。

## 对应的 Android API

AndroidX 的 `OnBackPressedCallback`，加在页面的 `getOnBackPressedDispatcher()` 上。`handlesBack` 就是这个回调的 `isEnabled()` / `setEnabled()`；回调的四个方法在 JS 里是四个事件。

## 参见

- [处理返回键和返回手势](../../guides/back.md)
- [`back`](back-event.md)、[`backstart`](backstart-event.md)、[`backprogress`](backprogress-event.md)、[`backcancel`](backcancel-event.md)
- [`BackEvent`](../back-event.md)
