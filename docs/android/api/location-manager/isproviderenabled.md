---
type: reference
native: "android.location.LocationManager#isProviderEnabled"
---

# `LocationManager`：`isProviderEnabled()` 方法

**`isProviderEnabled()`** 方法返回某个定位来源现在开没开。

## 语法

```
isProviderEnabled(provider)
```

### 参数

**`provider`**

定位来源的名字，比如 `'gps'`。按 `String()` 转成字符串，`null` 和 `undefined` 当作空串。必须是这台手机上有的来源（在 [`getProviders()`](getproviders.md) 里）。

### 返回值

布尔值。来源开着是 `true`，关着是 `false`。

- 每次调用都向系统问一次现在的状态。
- 来源打开或关掉时派发 [`providerschange`](providerschange-event.md)。
- 不要权限，没有定位权限时也能调。

### 异常

**`TypeError`**

- 一个参数都没传：`Failed to execute 'isProviderEnabled' on 'LocationManager': 1 argument required, but only 0 present.`
- 名字是空串：`Failed to execute 'isProviderEnabled' on 'LocationManager': the provider name is empty`
- 这台手机没有这个来源（不在 [`getProviders()`](getproviders.md) 里）：`Failed to execute 'isProviderEnabled' on 'LocationManager': there is no provider named "nacre-nothing"; this device has: …`，后面列出这台手机有的来源，用 ` / ` 隔开。

## 示例

```js
const manager = application.locationManager;
for (const provider of manager.getProviders()) {
  console.log(provider, manager.isProviderEnabled(provider) ? '开着' : '关着');
}
```

**结果**：控制台为这台手机上的每个定位来源输出一行，比如 `gps 开着`。

## 对应的 Android API

`LocationManager.isProviderEnabled(String provider)`。

## 参见

- [`providerschange`](providerschange-event.md)：来源打开或关掉了
- [`getProviders()`](getproviders.md)：`{ enabledOnly: true }` 一次拿到开着的全部来源
- [`isLocationEnabled`](islocationenabled.md)：系统的「位置信息」总开关
