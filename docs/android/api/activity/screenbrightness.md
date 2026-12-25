---
type: reference
native: "android.view.WindowManager.LayoutParams#screenBrightness"
---

# `Activity`：`screenBrightness` 属性

**`screenBrightness`** 属性是这个页面在前台时屏幕的亮度。显示二维码、条形码让别人扫的页面，常把它调到最亮。

## 值

0 到 1 的数，或者 `null`：

| 值 | 效果 |
| --- | --- |
| 0 到 1 | 这个页面在前台时，屏幕用这个亮度。0 最暗，1 最亮。没有单位，是从最暗到最亮的比例 |
| `null` | 跟着系统的亮度设置，包括自动亮度 |

- 可读：是。读回的是写进去的值：写 `0.3` 读回 `0.3`。
- 可写：是。写进去的值按 `Number()` 转换：写 `'1'` 得到 `1`。写 `undefined` 和写 `null` 一样。
- 默认值：`null`。
- 不改系统设置里的亮度。页面离开前台、页面关掉之后，屏幕回到系统的亮度。
- 只有 JS 自己会改它，所以没有变化事件。
- 页面销毁之后照样能读能写，读回最后写进去的值，但不再起作用。

### 写错时

抛异常，值不变。

转换之后不是有限的数，抛 `TypeError`：

```
TypeError: screenBrightness: expected a finite number or null, got "abc"
```

小于 0 或大于 1，抛 `RangeError`：

```
RangeError: screenBrightness: expected a number between 0 and 1, got 1.5
```

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.screenBrightness = 1;
  console.log(activity.screenBrightness);
  activity.screenBrightness = null;
  console.log(activity.screenBrightness);
});
```

**结果**：控制台依次输出 `1`、`null`。

## 对应的 Android API

窗口参数的 `WindowManager.LayoutParams.screenBrightness`。Java 用小于 0 的数（`BRIGHTNESS_OVERRIDE_NONE`，−1）表示跟着系统，这里用 `null`；Java 改了参数之后要 `getWindow().setAttributes(attrs)` 交回去，这里直接写属性。

## 参见

- [`isSecure`](issecure.md)：截屏、录屏里不显示这个页面
- [`keepScreenOn`](../view/keepscreenon.md)：让屏幕不自己熄灭
