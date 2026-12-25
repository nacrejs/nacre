---
type: reference
native: "android.location.LocationManager#MODE_CHANGED_ACTION"
---

# `LocationManager`：`locationenabledchange` 事件

**`locationenabledchange`** 事件在系统的「位置信息」开关打开或关掉时派发。新的状态读 [`isLocationEnabled`](islocationenabled.md)。

## 语法

```
application.locationManager.addEventListener('locationenabledchange', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)。`target` 是 `application.locationManager`，不能取消，不带别的数据。

## 什么时候派发

- 用户在系统设置或下拉的快捷设置里打开或关掉位置信息。
- 在稍后派发，不在系统通知的那一刻。监听器里读 `isLocationEnabled` 已经是新的值。
- 不要权限。
- 监听器里按 `isLocationEnabled` 的值处理，不要按收到的次数。
- `removeEventListener` 之后不再收到。

## 示例

```js
const manager = application.locationManager;
manager.addEventListener('locationenabledchange', () => {
  if (manager.isLocationEnabled) {
    console.log('位置信息打开了');
  } else {
    console.log('位置信息关掉了，取不到位置');
  }
});
```

**效果**：用户关掉位置信息时，控制台输出 `位置信息关掉了，取不到位置`；打开时输出 `位置信息打开了`。

## 对应的 Android API

接收 `LocationManager.MODE_CHANGED_ACTION` 广播。JS 里第一次加这个事件的监听器时才向系统注册。

## 参见

- [`isLocationEnabled`](islocationenabled.md)
- [`providerschange`](providerschange-event.md)：某个定位来源打开或关掉
