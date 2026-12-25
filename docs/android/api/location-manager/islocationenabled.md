---
type: reference
native: "android.location.LocationManager#isLocationEnabled"
---

# `LocationManager`：`isLocationEnabled` 属性

**`isLocationEnabled`** 只读属性表示系统的「位置信息」开关开没开。这是系统设置和下拉的快捷设置里的那个总开关，用户关掉它，手机上所有 App 都取不到位置。

## 值

布尔值。

- 可读：是。每次读都向系统问一次现在的状态。
- 可写：否。给它赋值抛 `TypeError`。App 不能替用户打开或关掉这个开关。
- `true`：位置信息开着。
- `false`：位置信息关着。
- 不要权限，没有定位权限时也能读。
- 用户打开或关掉它时派发 [`locationenabledchange`](locationenabledchange-event.md)。

## 示例

```js
const manager = application.locationManager;

function showLocationState() {
  console.log(manager.isLocationEnabled ? '位置信息开着' : '位置信息关着，请在系统设置里打开');
}

showLocationState();
manager.addEventListener('locationenabledchange', showLocationState);
```

**效果**

- 控制台先按现在的状态输出一句。
- 用户在系统设置里打开或关掉位置信息时，再输出一句。

## 对应的 Android API

`LocationManager.isLocationEnabled()`，改成了只读属性。

## 参见

- [`locationenabledchange`](locationenabledchange-event.md)：它变了
- [`isProviderEnabled()`](isproviderenabled.md)：某一个定位来源开没开
