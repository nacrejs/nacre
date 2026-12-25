---
type: reference
native: "android.app.NotificationChannel#getLightColor"
---

# `NotificationChannel`：`lightColor` 属性

**`lightColor`** 只读属性是通知灯的颜色：有通知灯的手机上，这一类通知到了时灯用这个颜色闪。`null` 是不亮灯。

## 值

一个[颜色](../colors.md)字符串，或者 `null`。

- 可读：是。读回构造时写的字符串，原样：写 `'#F00'` 读回 `'#F00'`。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：不亮灯。
- [`getNotificationChannel()`](../notification-manager/getnotificationchannel.md) 读到的是系统保存的颜色，写成小写的 `'#rrggbb'`，带透明度时 `'#rrggbbaa'`：建的时候写 `'#F00'`，读到 `'#ff0000'`。
- 很多手机没有通知灯，设了也看不到。

### 写错时

构造时写的不是合法的颜色，抛 `TypeError`：

```
TypeError: Failed to construct 'NotificationChannel': init.lightColor: "#GGG" is not a valid color
```

## 示例

```js
const channel = new NotificationChannel({ id: 'chat', name: '聊天消息', importance: 'high', lightColor: '#00ff00' });
console.log(channel.lightColor);
```

**结果**：控制台输出 `#00ff00`。

## 对应的 Android API

`NotificationChannel.enableLights(boolean)` 和 `setLightColor(int)` 合成这一个值：`null` 是 `enableLights(false)`，一个颜色是 `enableLights(true)` 加 `setLightColor()`。读是 `shouldShowLights()` 和 `getLightColor()`。Java 的颜色是 ARGB 整数，这里是 CSS 写法的字符串，见[颜色](../colors.md)。

## 参见

- [颜色](../colors.md)：能写哪些颜色
