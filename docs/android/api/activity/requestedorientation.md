---
type: reference
native: "android.app.Activity#setRequestedOrientation"
---

# `Activity`：`requestedOrientation` 属性

**`requestedOrientation`** 属性是页面希望屏幕朝哪个方向显示：固定竖屏、固定横屏、跟着手机转，等等。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'unspecified'` | 不指定，由系统决定 |
| `'portrait'` | 竖屏 |
| `'landscape'` | 横屏 |
| `'reversePortrait'` | 倒过来的竖屏 |
| `'reverseLandscape'` | 反方向的横屏 |
| `'sensorPortrait'` | 竖屏，正着、倒着跟着手机的方向传感器转 |
| `'sensorLandscape'` | 横屏，两个方向跟着方向传感器转 |
| `'sensor'` | 跟着方向传感器转，不管用户有没有锁定屏幕方向。有的手机不转到倒过来的竖屏 |
| `'fullSensor'` | 跟着方向传感器在四个方向上转，包括手机平时不用的倒过来的竖屏 |
| `'user'` | 用户在系统里设的方向 |
| `'userPortrait'` | 竖屏；用户打开了自动旋转时，正着、倒着跟着方向传感器转 |
| `'userLandscape'` | 横屏；用户打开了自动旋转时，两个方向跟着方向传感器转 |
| `'fullUser'` | 用户打开了自动旋转时在四个方向上转，锁定时和 `'user'` 一样 |
| `'nosensor'` | 不看方向传感器：手机怎么转，屏幕都不转 |
| `'behind'` | 和它下面那个页面一样 |
| `'locked'` | 锁在现在的方向 |

- 可读：是。读回的是写进去的值。
- 可写：是。
- 默认值：`'unspecified'`。
- 只有 JS 自己会改它，所以没有变化事件。屏幕真的转过去之后，页面派发 [`configurationchange`](configurationchange-event.md)，[`configuration`](configuration.md) 的 [`orientation`](../configuration/orientation.md) 变成新的朝向。
- 写 `'landscape'` 之后屏幕转成横屏，写回 `'unspecified'` 之后转回竖屏。
- 从 Android 16 起，在大屏（最短边 600 dp 及以上）上系统不理它。
- 页面销毁之后照样能读能写，读回最后写进去的值，但不再起作用。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] requestedOrientation has no value "sideways"; expected one of: unspecified / landscape / portrait / user / behind / sensor / nosensor / sensorLandscape / sensorPortrait / reverseLandscape / reversePortrait / fullSensor / userLandscape / userPortrait / fullUser / locked, ignored
```

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('configurationchange', () => {
    console.log('现在是', activity.configuration.orientation);
  });
  activity.requestedOrientation = 'landscape';
  console.log(activity.requestedOrientation);
});
```

**效果**

- 控制台先输出 `landscape`。
- 手机竖着拿时，屏幕转成横屏。
- 转过去之后，控制台输出 `现在是 landscape`。

## 对应的 Android API

`Activity.setRequestedOrientation(int)`、`getRequestedOrientation()`，合成了一个可读写的属性。取值是 `ActivityInfo.SCREEN_ORIENTATION_*` 去掉前缀：`SCREEN_ORIENTATION_SENSOR_LANDSCAPE` 写成 `'sensorLandscape'`，其余同理。Java 也可以在清单的 `android:screenOrientation` 里写；这里在页面上直接写。

## 参见

- [`configuration`](configuration.md)：屏幕现在的朝向
- [`configurationchange`](configurationchange-event.md)：转屏之后派发
- [处理页面和它的生命周期](../../guides/activities.md#处理配置变化)
