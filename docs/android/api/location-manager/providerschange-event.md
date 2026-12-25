---
type: reference
native: "android.location.LocationManager#PROVIDERS_CHANGED_ACTION"
---

# `LocationManager`：`providerschange` 事件

**`providerschange`** 事件在定位来源打开或关掉时派发。哪个来源现在开着，用 [`isProviderEnabled()`](isproviderenabled.md) 或 [`getProviders({ enabledOnly: true })`](getproviders.md) 读。

## 语法

```
application.locationManager.addEventListener('providerschange', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)。`target` 是 `application.locationManager`，不能取消，不带别的数据：不说明是哪个来源变了。

## 什么时候派发

- 有定位来源打开或关掉。用户关掉系统的「位置信息」开关时也派发。
- 在稍后派发，不在系统通知的那一刻。
- 不要权限。
- 监听器里重新读来源的状态，不要按收到的次数。
- `removeEventListener` 之后不再收到。

## 示例

```js
const manager = application.locationManager;
manager.addEventListener('providerschange', () => {
  console.log('开着的定位来源：', manager.getProviders({ enabledOnly: true }).join(', ') || '没有');
});
```

**效果**：定位来源打开或关掉时，控制台输出现在开着的来源；一个都没开时输出 `开着的定位来源： 没有`。

## 对应的 Android API

接收 `LocationManager.PROVIDERS_CHANGED_ACTION` 广播。JS 里第一次加这个事件的监听器时才向系统注册。

## 参见

- [`isProviderEnabled()`](isproviderenabled.md)
- [`locationenabledchange`](locationenabledchange-event.md)：系统的「位置信息」总开关
