# 获取位置

这一篇讲怎么拿到手机现在的位置：申请定位权限，取一次位置，在页面看得见时持续收位置并在看不见时停下，以及用户关掉了系统的「位置信息」开关时怎么办。用到 [`LocationManager`](../api/location-manager.md)（从 [`application.locationManager`](../api/application/locationmanager.md) 拿到）、位置 [`ALocation`](../api/a-location.md) 和事件 [`LocationChangeEvent`](../api/location-change-event.md)。

手机上算出位置的方式叫**定位来源**（provider），每种有一个名字：`'gps'` 用卫星定位，`'network'` 按附近的基站和 Wi-Fi 定位，`'fused'`（Android 12 起）由系统综合几种方式定位，`'passive'` 只收别的 App 要来的位置。取位置的方法都要指定从哪个来源取，见 [`LocationManager`](../api/location-manager.md#定位来源)。

## 推荐的做法

- **用户要用和位置有关的功能时再申请权限**，两个定位权限一起申请。用户点了「附近的门店」再问，他知道 App 为什么要位置。
- **只要一次位置时，用 `getCurrentLocation()`。** 不要为了一个位置开持续更新再关掉。上一次的位置够新时，用 `getLastKnownLocation()` 直接拿，不定位。
- **持续收位置只在页面看得见的时候**：在页面的 `start` 里开始，在 `stop` 里停掉。定位耗电，用户看不见时收到的位置也没人看。
- **判断位置有多旧，用 `elapsedRealtime`，不用 `time`。** `time` 是手机的日期时间，用户改了时间它就跟着跳。
- **用户关掉了「位置信息」时，告诉他去打开。** App 不能替用户打开。

## 第一个例子

先在项目的 `nacre.config.json` 里声明两个定位权限：

```json
{
  "permissions": [
    "android.permission.ACCESS_COARSE_LOCATION",
    "android.permission.ACCESS_FINE_LOCATION"
  ]
}
```

改了 `permissions` 之后重新生成工程、重新装到手机上，见[配置 App](project-config.md#声明权限)。

然后在 `main.js` 里，用户点一下文字时申请权限、取一次位置，显示出来：

```js
const FINE = 'android.permission.ACCESS_FINE_LOCATION';
const COARSE = 'android.permission.ACCESS_COARSE_LOCATION';
const manager = application.locationManager;

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const label = new TextView();
  label.text = '点这里看看我在哪';
  label.textSize = 24;
  label.paddingTop = 80;
  label.paddingStart = 24;
  label.addEventListener('click', async () => {
    if (application.checkSelfPermission(FINE) !== 'granted') {
      const result = await activity.requestPermissions([COARSE, FINE]);
      if (result[FINE] !== 'granted') {
        label.text = '没有精确位置的权限';
        return;
      }
    }
    label.text = '定位中…';
    const location = await manager.getCurrentLocation(LocationManager.GPS_PROVIDER);
    label.text = location === null
      ? '没有定到位'
      : location.latitude.toFixed(5) + ', ' + location.longitude.toFixed(5);
  });
  activity.contentView = label;
});
```

**效果**：

- 页面上显示 `点这里看看我在哪`。
- 第一次点，系统弹出对话框，问是否允许 App 获取位置。
- 用户同意后，文字变成 `定位中…`，定到位后变成保留 5 位小数的纬度和经度。
- 用户不同意时，文字变成 `没有精确位置的权限`。
- 同意过之后再点，不再弹对话框，直接定位。

下面各节沿用这里的 `FINE`、`COARSE`、`manager` 和 `activity`。单独试某一节时，先写下面几行，再接着写那一节的代码：

```js
const FINE = 'android.permission.ACCESS_FINE_LOCATION';
const COARSE = 'android.permission.ACCESS_COARSE_LOCATION';
const manager = application.locationManager;
const activity = application.activities[0];
if (activity === undefined) throw new Error('还没有页面');
```

## 申请定位权限

定位有两个运行时权限：`ACCESS_FINE_LOCATION` 能拿到精确的位置，`ACCESS_COARSE_LOCATION` 只能拿到大致的位置。两个都在 `nacre.config.json` 里声明，申请时一起申请。

从 Android 12 起，系统的对话框里用户可以选只给大致位置。这时 `ACCESS_COARSE_LOCATION` 是 `granted`，`ACCESS_FINE_LOCATION` 是 `denied`。

```js
/** @returns {Promise<'fine' | 'coarse' | null>} */
async function askForLocation() {
  if (application.checkSelfPermission(FINE) === 'granted') return 'fine';
  const result = await activity.requestPermissions([COARSE, FINE]);
  if (result[FINE] === 'granted') return 'fine';
  if (result[COARSE] === 'granted') return 'coarse';
  return null;
}

askForLocation().then((level) => {
  console.log('定位权限', level ?? '没有');
});
```

**效果**：已经有精确位置的权限时直接输出 `定位权限 fine`。没有时弹出对话框，用户答完之后输出 `定位权限 fine`、`定位权限 coarse` 或 `定位权限 没有`。

- 只有大致位置的权限时，`'gps'` 用不了，取位置得到 `NotAllowedError`。用 `'network'` 或 `'fused'`。
- 用户拒绝过之后要不要先说明、拒绝两次之后怎么办，见[申请运行时权限](permissions.md)。

## 选定位来源

一台手机上有哪些来源看机型。用 [`getProviders()`](../api/location-manager/getproviders.md) 查现在开着的，按想要的顺序挑一个：

```js
/** @returns {string | null} */
function pickProvider() {
  const enabled = manager.getProviders({ enabledOnly: true });
  const fine = application.checkSelfPermission(FINE) === 'granted';
  const wanted = [LocationManager.FUSED_PROVIDER, fine ? LocationManager.GPS_PROVIDER : undefined, LocationManager.NETWORK_PROVIDER];
  for (const name of wanted) {
    if (name !== undefined && enabled.includes(name)) return name;
  }
  return null;
}

console.log('用', pickProvider() ?? '（没有能用的来源）');
```

**效果**：手机上有开着的 `'fused'` 时输出 `用 fused`；没有时，有精确位置的权限就选 `'gps'`，否则选 `'network'`；都没有时输出 `用 （没有能用的来源）`。

- Android 11 上没有 `LocationManager.FUSED_PROVIDER`，读到 `undefined`，上面的代码跳过它。
- 传给取位置的方法的名字，必须在 `getProviders()` 里，否则抛 `TypeError`。

## 先用上一次的位置

[`getLastKnownLocation()`](../api/location-manager/getlastknownlocation.md) 不定位，当场给出这个来源上一次的位置。它可能很旧，用 [`elapsedRealtime`](../api/a-location/elapsedrealtime.md) 算有多旧，够新就直接用，不够新再定位：

```js
/** @param {string} provider */
async function whereAmI(provider) {
  const last = manager.getLastKnownLocation(provider);
  if (last !== null && last.elapsedRealtime !== null && performance.now() - last.elapsedRealtime < 120000) {
    return last;
  }
  return manager.getCurrentLocation(provider);
}

whereAmI(LocationManager.GPS_PROVIDER).then((location) => {
  console.log(location === null ? '没有定到位' : location.latitude + ', ' + location.longitude);
});
```

**效果**：有了精确位置的权限之后，上一次的位置是 2 分钟以内定的时，马上输出它的经纬度；不然先定位，定到后输出。

`elapsedRealtime` 和 [`performance.now()`](../api/performance/now.md) 用同一个时钟，相减就是过了多少毫秒。在 App 启动之前定的位置，`elapsedRealtime` 是负数，照样可以相减。

## 等太久就不等了

定位可能要等一会儿。给 [`getCurrentLocation()`](../api/location-manager/getcurrentlocation.md) 一个 `signal`，到时间就中止：

```js
const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 10000);
manager.getCurrentLocation(LocationManager.GPS_PROVIDER, { signal: controller.signal }).then(
  (location) => {
    clearTimeout(timer);
    console.log(location === null ? '没有定到位' : '定到了');
  },
  (err) => {
    clearTimeout(timer);
    if (err instanceof DOMException && err.name === 'AbortError') console.log('10 秒还没定到，不等了');
    else console.log('出错了', err);
  },
);
```

**效果**：10 秒内定到位时输出 `定到了`；10 秒还没定到时系统停止定位，输出 `10 秒还没定到，不等了`。

- 中止时 `Promise` 以 `signal.reason` 拒绝。`abort()` 不带参数时，`signal.reason` 是一个 `name` 为 `AbortError` 的 `DOMException`。
- 从 Android 12 起，也可以给 `duration`（毫秒）：到时间还没定到，`Promise` 兑现成 `null`。Android 11 上给 `duration` 抛 `NotSupportedError`。

## 页面看得见时持续收位置

导航、运动记录这类要一直跟着位置走的功能，用 [`requestLocationUpdates()`](../api/location-manager/requestlocationupdates.md) 开始持续收位置，位置从 `application.locationManager` 上的 [`locationchange`](../api/location-manager/locationchange-event.md) 事件来。在页面的 [`start`](../api/activity/start-event.md) 里开始，在 [`stop`](../api/activity/stop-event.md) 里用 [`removeUpdates()`](../api/location-manager/removeupdates.md) 停掉：

```js
manager.addEventListener('locationchange', (e) => {
  const newest = e.locations[e.locations.length - 1];
  console.log('现在在', newest.latitude.toFixed(5), newest.longitude.toFixed(5));
});

function startUpdates() {
  if (application.checkSelfPermission(FINE) !== 'granted') return;
  manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 2000 });
}

activity.addEventListener('start', startUpdates);
activity.addEventListener('stop', () => {
  manager.removeUpdates(LocationManager.GPS_PROVIDER);
});
if (activity.lifecycleState === 'started' || activity.lifecycleState === 'resumed') startUpdates();
```

**效果**：有了精确位置的权限、页面看得见时，大约每 2 秒输出一次现在的经纬度。切到别的 App 时停下；切回来时接着输出。

- 页面已经看得见时，`start` 不会补发，所以最后一行先看一下 [`lifecycleState`](../api/activity/lifecyclestate.md)，已经看得见就马上开始。在 `activitycreate` 的回调里订 `start` 时，不用这一行。
- 对同一个来源再调一次 `requestLocationUpdates()`，是换成新的参数，不会收到两份。
- 页面被关掉时也会收到 `stop`，位置跟着停掉。
- App 退到后台之后，系统不再给只有使用期间权限的 App 送位置。

`locations` 一般只有一个位置。系统把几个位置攒起来一起送时有几个，旧的在前，见 [`locations`](../api/location-change-event/locations.md)。

## 省电

不需要那么勤、那么准的时候，放宽 `requestLocationUpdates()` 的参数。`quality`、`maxUpdateDelay` 这些从 Android 12 起才能给，Android 11 上给了抛 `NotSupportedError`，所以按系统版本加：

```js
/** @type {LocationUpdateRequest} */
const request = { interval: 60000, minUpdateDistance: 100 };
if (Build.VERSION.SDK_INT >= 31) {
  request.quality = 'lowPower';
  request.maxUpdateDelay = 300000;
}
manager.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, request);
```

**效果**：大约每分钟最多一次，位置要移动 100 米以上才送来。Android 12 起，系统尽量省电，还可以把最多 5 分钟的位置攒起来一次送来，这时一次 `locationchange` 里有几个位置。

| 参数 | 作用 |
| --- | --- |
| `interval` | 希望多久来一次，毫秒 |
| `minUpdateDistance` | 至少移动多少米才送来新的位置 |
| `quality` | `'highAccuracy'`、`'balancedPowerAccuracy'`（不给时是它）、`'lowPower'` |
| `maxUpdateDelay` | 可以攒多久再一起送，毫秒 |

还有 `minUpdateInterval`、`maxUpdates`、`duration`，见 [`requestLocationUpdates()`](../api/location-manager/requestlocationupdates.md)。

## 用户关掉了位置信息

系统的「位置信息」开关关着时，所有 App 都取不到位置。读 [`isLocationEnabled`](../api/location-manager/islocationenabled.md) 看它开没开，开关变了时 `application.locationManager` 上派发 [`locationenabledchange`](../api/location-manager/locationenabledchange-event.md)：

```js
function onLocationSetting() {
  if (!manager.isLocationEnabled) {
    console.log('位置信息关着：请在系统设置里打开');
    return;
  }
  console.log('位置信息开着');
  if (application.checkSelfPermission(FINE) === 'granted') {
    manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 2000 });
  }
}

onLocationSetting();
manager.addEventListener('locationenabledchange', onLocationSetting);
```

**效果**：开着时输出 `位置信息开着` 并开始收位置。用户在系统设置或下拉的快捷设置里关掉位置信息时，输出 `位置信息关着：请在系统设置里打开`；再打开时，输出 `位置信息开着` 并接着收位置。

- 在 Pixel 6（Android 17）上验过：关掉、打开位置信息时各派发 `locationenabledchange`，监听器里读到的 `isLocationEnabled` 已经是新的值。
- 打开时再调一次 `requestLocationUpdates()`：对同一个来源是换参数，不会重复，即使系统在关闭期间停掉了持续定位也能接着收。
- 某一个来源打开或关掉时派发 [`providerschange`](../api/location-manager/providerschange-event.md)，用 [`isProviderEnabled()`](../api/location-manager/isproviderenabled.md) 读每个来源。

## 算距离和方向

[`distanceTo()`](../api/a-location/distanceto.md) 算到另一个点的距离（米），[`bearingTo()`](../api/a-location/bearingto.md) 算往那里去的方向（度，从正北顺时针量）。另一个点可以是任何带 `latitude`、`longitude` 的对象：

```js
const store = { latitude: 39.9042, longitude: 116.4074 };
const here = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
console.log('离门店', (here.distanceTo(store) / 1000).toFixed(1), '公里');
console.log('方向', here.bearingTo(store).toFixed(1), '度');
```

**效果**：控制台输出 `离门店 1065.8 公里` 和 `方向 -24.1 度`（北偏西 24.1 度）。

这两个方法只在 JS 里计算，不要权限，不用定位。实际用时，把 `here` 换成取到的位置。

## 出错时

```js
try {
  manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 1000 });
} catch (err) {
  if (err instanceof DOMException && err.name === 'NotAllowedError') console.log('没有定位权限');
  else if (err instanceof TypeError) console.log('参数写错了', err.message);
  else throw err;
}
```

**效果**：没有定位权限时输出 `没有定位权限`。

| 出错的情况 | 错误 |
| --- | --- |
| 没有定位权限 | `NotAllowedError`（`DOMException`）。`getLastKnownLocation()`、`requestLocationUpdates()` 当场抛；`getCurrentLocation()` 返回的 `Promise` 拒绝 |
| 来源名不在 `getProviders()` 里，或者是空串 | `TypeError`，当场抛，报错里列出这台手机有的来源 |
| `requestLocationUpdates()` 没给 `interval`，或者参数的类型、名字不对 | `TypeError`，当场抛 |
| 参数比允许的最小值小，比如 `interval` 是负的 | `RangeError`，当场抛 |
| Android 11 上给了 Android 12 起才有的选项 | `NotSupportedError`（`DOMException`），当场抛 |

用户在系统设置里撤销了定位权限时，系统结束 App 的进程，见[申请运行时权限](permissions.md#用户在系统设置里改了权限)。

## 参见

- [`LocationManager`](../api/location-manager.md)：取位置、持续收位置、「位置信息」开关
- [`ALocation`](../api/a-location.md)：位置的各个量、算距离和方向
- [`LocationChangeEvent`](../api/location-change-event.md)：`locationchange` 的事件对象
- [申请运行时权限](permissions.md)
- [处理页面和它的生命周期](activities.md)：`start`、`stop` 等页面事件
- [配置 App](project-config.md#声明权限)：在 `nacre.config.json` 里声明权限
