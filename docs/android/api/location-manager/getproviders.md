---
type: reference
native: "android.location.LocationManager#getProviders"
---

# `LocationManager`：`getProviders()` 方法

**`getProviders()`** 方法返回这台手机上的定位来源的名字。

## 语法

```
getProviders()
getProviders({ enabledOnly })
```

### 参数

**`options.enabledOnly`**

可选。布尔值，按 `Boolean()` 转换，不给是 `false`。

- `false`：返回这台手机上所有的定位来源，开着的和关着的都有。
- `true`：只返回现在开着的。

整个 options 可以不传，传 `null` 或 `undefined` 当作没传。

### 返回值

一个冻结的字符串数组，每项是一个定位来源的名字，比如 `'gps'`。每次调用返回一个新的数组。

- 不管 App 有没有定位权限，结果都一样：列的是系统有哪些来源、开没开，不是 App 能用哪些。能不能用看权限，用 [`application.checkSelfPermission()`](../application.md) 查。
- `enabledOnly: true` 的结果是不带参数的结果的一部分：其中 [`isProviderEnabled()`](isproviderenabled.md) 是 `true` 的那些。
- 取位置的方法只认这个列表里的名字，别的名字抛 `TypeError`。
- 在 Pixel 6（Android 17）上，没有定位权限时结果里也有 `'passive'`。别的名字和顺序看手机。

### 异常

**`TypeError`**

options 不是对象：`Failed to execute 'getProviders' on 'LocationManager': options must be an object, got 5`（`got` 后面是传进来的值）。

## 示例

```js
const manager = application.locationManager;
console.log('全部：', manager.getProviders().join(', '));
console.log('开着的：', manager.getProviders({ enabledOnly: true }).join(', '));
```

**结果**：控制台输出两行：这台手机上全部的定位来源，和其中现在开着的。在 Pixel 6（Android 17）上，第一行里有 `passive`。

## 对应的 Android API

`LocationManager.getAllProviders()` 和 `getProviders(boolean enabledOnly)`，写法不同：

- 不带参数（或 `enabledOnly: false`）是 Java 的 `getAllProviders()`：系统有的全部来源。
- Java 的 `getProviders(enabledOnly)` 会去掉 App 没有权限用的来源，一个定位权限都没有时得到空列表。这里不按权限去掉：`enabledOnly: true` 是全部来源里 `isProviderEnabled()` 是 `true` 的那些。
- 参数改成了 options 对象。Java 返回 `List<String>`，这里是冻结的数组。

## 参见

- [`hasProvider()`](hasprovider.md)：有没有某一个来源
- [`isProviderEnabled()`](isproviderenabled.md)：某一个来源开没开
- [`LocationManager`](../location-manager.md#定位来源)：几种定位来源
