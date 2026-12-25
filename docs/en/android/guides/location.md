# Getting the location

This guide covers how to get the phone's current position: asking for the location permission, getting one position, receiving positions continuously while an activity is visible and stopping when it isn't, and what to do when the user turns off the system's location setting. It uses [`LocationManager`](../api/location-manager.md) (available from [`application.locationManager`](../api/application/locationmanager.md)), the position [`ALocation`](../api/a-location.md) and the event [`LocationChangeEvent`](../api/location-change-event.md).

A way the phone works out a position is called a **location provider**, and each has a name: `'gps'` fixes positions with satellites, `'network'` from nearby cell towers and Wi-Fi, `'fused'` (from Android 12) has the system combine several ways, and `'passive'` only receives the positions other apps asked for. Every method that gets positions says which provider to get them from; see [`LocationManager`](../api/location-manager.md#providers).

## Recommended approach

- **Ask for the permission when the user is about to use a location feature**, and ask for both location permissions together. If location is asked for when the user taps "Stores nearby", they know why the app wants it.
- **For one position, use `getCurrentLocation()`.** Don't start continuous updates and stop them just to get one position. When the last position is recent enough, take it with `getLastKnownLocation()` without fixing a new one.
- **Receive positions continuously only while the activity is visible**: start in the activity's `start` and stop in its `stop`. Positioning uses power, and positions received while the user can't see the activity go unused.
- **To tell how old a position is, use `elapsedRealtime`, not `time`.** `time` is the phone's date and time, and jumps when the user changes the time.
- **When the user has turned location off, tell them to turn it on.** The app can't turn it on for them.

## A first example

First declare the two location permissions in the project's `nacre.config.json`:

```json
{
  "permissions": [
    "android.permission.ACCESS_COARSE_LOCATION",
    "android.permission.ACCESS_FINE_LOCATION"
  ]
}
```

After changing `permissions`, generate the project again and install it on the phone again; see [Configuring the app](project-config.md#declaring-permissions).

Then in `main.js`, when the user taps the text, ask for the permission, get one position, and show it:

```js
const FINE = 'android.permission.ACCESS_FINE_LOCATION';
const COARSE = 'android.permission.ACCESS_COARSE_LOCATION';
const manager = application.locationManager;

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const label = new TextView();
  label.text = 'Tap here to see where I am';
  label.textSize = 24;
  label.paddingTop = 80;
  label.paddingStart = 24;
  label.addEventListener('click', async () => {
    if (application.checkSelfPermission(FINE) !== 'granted') {
      const result = await activity.requestPermissions([COARSE, FINE]);
      if (result[FINE] !== 'granted') {
        label.text = 'No permission for the precise location';
        return;
      }
    }
    label.text = 'Locating…';
    const location = await manager.getCurrentLocation(LocationManager.GPS_PROVIDER);
    label.text = location === null
      ? 'No position'
      : location.latitude.toFixed(5) + ', ' + location.longitude.toFixed(5);
  });
  activity.contentView = label;
});
```

**Effect**:

- The activity shows `Tap here to see where I am`.
- On the first tap, the system shows a dialog asking whether to let the app get the location.
- After the user agrees, the text becomes `Locating…`, and once a position is fixed it becomes the latitude and longitude to 5 decimal places.
- When the user doesn't agree, the text becomes `No permission for the precise location`.
- After agreeing once, tapping again fixes a position directly without the dialog.

The sections below reuse `FINE`, `COARSE`, `manager` and `activity` from here. To try a section on its own, write the lines below first, then the code of that section:

```js
const FINE = 'android.permission.ACCESS_FINE_LOCATION';
const COARSE = 'android.permission.ACCESS_COARSE_LOCATION';
const manager = application.locationManager;
const activity = application.activities[0];
if (activity === undefined) throw new Error('No activity yet');
```

## Asking for the location permission

Location has two runtime permissions: `ACCESS_FINE_LOCATION` gives the precise position, and `ACCESS_COARSE_LOCATION` only an approximate one. Declare both in `nacre.config.json`, and ask for both together.

From Android 12, the user can choose in the system's dialog to give only the approximate location. Then `ACCESS_COARSE_LOCATION` is `granted` and `ACCESS_FINE_LOCATION` is `denied`.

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
  console.log('Location permission', level ?? 'none');
});
```

**Effect**: When the app already has the precise location permission, it prints `Location permission fine` right away. Otherwise the dialog appears, and after the user answers it prints `Location permission fine`, `Location permission coarse` or `Location permission none`.

- With only the approximate location permission, `'gps'` can't be used, and getting positions gives `NotAllowedError`. Use `'network'` or `'fused'`.
- For whether to explain first after the user has said no, and what to do after two denials, see [Requesting runtime permissions](permissions.md).

## Choosing a location provider

Which providers a phone has depends on the model. Use [`getProviders()`](../api/location-manager/getproviders.md) to see which ones are on, and pick one in the order you want:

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

console.log('Using', pickProvider() ?? '(no usable provider)');
```

**Effect**: When the phone has `'fused'` turned on, it prints `Using fused`; otherwise it picks `'gps'` when the app has the precise location permission, and `'network'` when it doesn't; when there is none, it prints `Using (no usable provider)`.

- Android 11 has no `LocationManager.FUSED_PROVIDER`; it reads as `undefined`, and the code above skips it.
- The name passed to a method that gets positions must be in `getProviders()`; otherwise it throws `TypeError`.

## Using the last position first

[`getLastKnownLocation()`](../api/location-manager/getlastknownlocation.md) doesn't fix a position; it gives this provider's last position right away. It may be old, so use [`elapsedRealtime`](../api/a-location/elapsedrealtime.md) to work out how old it is, use it when it is recent enough, and fix a new one when it isn't:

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
  console.log(location === null ? 'No position' : location.latitude + ', ' + location.longitude);
});
```

**Effect**: Once the app has the precise location permission, when the last position was fixed within the last 2 minutes, it prints its latitude and longitude right away; otherwise it fixes a new position first and prints that.

`elapsedRealtime` is on the same clock as [`performance.now()`](../api/performance/now.md); subtracting gives the milliseconds since. For a position fixed before the app started, `elapsedRealtime` is negative, and subtracting still works.

## Giving up after waiting too long

A fix can take a while. Give [`getCurrentLocation()`](../api/location-manager/getcurrentlocation.md) a `signal`, and abort when time is up:

```js
const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 10000);
manager.getCurrentLocation(LocationManager.GPS_PROVIDER, { signal: controller.signal }).then(
  (location) => {
    clearTimeout(timer);
    console.log(location === null ? 'No position' : 'Got it');
  },
  (err) => {
    clearTimeout(timer);
    if (err instanceof DOMException && err.name === 'AbortError') console.log('No position after 10 seconds; giving up');
    else console.log('Error', err);
  },
);
```

**Effect**: When a position is fixed within 10 seconds it prints `Got it`; when none is fixed after 10 seconds, the system stops the fix and it prints `No position after 10 seconds; giving up`.

- On abort the `Promise` is rejected with `signal.reason`. When `abort()` is called without an argument, `signal.reason` is a `DOMException` whose `name` is `AbortError`.
- From Android 12 you can also give `duration` (milliseconds): when no position is fixed by then, the `Promise` fulfills with `null`. Giving `duration` on Android 11 throws `NotSupportedError`.

## Receiving positions while the activity is visible

For features that follow the position all the time, such as navigation and workout tracking, use [`requestLocationUpdates()`](../api/location-manager/requestlocationupdates.md) to start receiving positions continuously; they arrive as the [`locationchange`](../api/location-manager/locationchange-event.md) event on `application.locationManager`. Start in the activity's [`start`](../api/activity/start-event.md), and stop with [`removeUpdates()`](../api/location-manager/removeupdates.md) in its [`stop`](../api/activity/stop-event.md):

```js
manager.addEventListener('locationchange', (e) => {
  const newest = e.locations[e.locations.length - 1];
  console.log('Now at', newest.latitude.toFixed(5), newest.longitude.toFixed(5));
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

**Effect**: With the precise location permission and the activity visible, it prints the current latitude and longitude about every 2 seconds. It stops when the user switches to another app, and carries on when they switch back.

- When the activity is already visible, `start` isn't fired again, so the last line checks [`lifecycleState`](../api/activity/lifecyclestate.md) and starts right away if the activity is already visible. When you subscribe to `start` in the `activitycreate` callback, you don't need that line.
- Calling `requestLocationUpdates()` again for the same provider switches to the new parameters; you don't get two streams.
- When the activity is closed it also receives `stop`, and positions stop with it.
- After the app goes to the background, the system no longer sends positions to an app that only has while-in-use permission.

`locations` usually holds one position. When the system collects several and sends them together it holds several, oldest first; see [`locations`](../api/location-change-event/locations.md).

## Saving power

When you don't need positions that often or that accurately, relax `requestLocationUpdates()`'s parameters. `quality`, `maxUpdateDelay` and the like can only be given from Android 12, and throw `NotSupportedError` on Android 11, so add them by system version:

```js
/** @type {LocationUpdateRequest} */
const request = { interval: 60000, minUpdateDistance: 100 };
if (Build.VERSION.SDK_INT >= 31) {
  request.quality = 'lowPower';
  request.maxUpdateDelay = 300000;
}
manager.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, request);
```

**Effect**: At most about once a minute, and only after the position has moved more than 100 meters. From Android 12, the system saves power as much as it can and may collect up to 5 minutes of positions and send them at once; one `locationchange` then holds several positions.

| Parameter | What it does |
| --- | --- |
| `interval` | How often you would like a position, in milliseconds |
| `minUpdateDistance` | How many meters the position must move before a new one is sent |
| `quality` | `'highAccuracy'`, `'balancedPowerAccuracy'` (the default), `'lowPower'` |
| `maxUpdateDelay` | How long positions may be held back to send together, in milliseconds |

There are also `minUpdateInterval`, `maxUpdates` and `duration`; see [`requestLocationUpdates()`](../api/location-manager/requestlocationupdates.md).

## The user turned location off

While the system's location setting is off, no app can get positions. Read [`isLocationEnabled`](../api/location-manager/islocationenabled.md) to see whether it is on; when it changes, [`locationenabledchange`](../api/location-manager/locationenabledchange-event.md) is dispatched on `application.locationManager`:

```js
function onLocationSetting() {
  if (!manager.isLocationEnabled) {
    console.log('Location is off; please turn it on in the system settings');
    return;
  }
  console.log('Location is on');
  if (application.checkSelfPermission(FINE) === 'granted') {
    manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 2000 });
  }
}

onLocationSetting();
manager.addEventListener('locationenabledchange', onLocationSetting);
```

**Effect**: While it is on, it prints `Location is on` and starts receiving positions. When the user turns location off in the system settings or the pull-down quick settings, it prints `Location is off; please turn it on in the system settings`; when they turn it back on, it prints `Location is on` and carries on receiving positions.

- Verified on a Pixel 6 (Android 17): `locationenabledchange` is dispatched when location is turned off and when it is turned on, and the listener already reads the new value of `isLocationEnabled`.
- Call `requestLocationUpdates()` again when it is turned on: for the same provider it switches the parameters and doesn't duplicate, so receiving carries on even if the system stopped continuous positioning while location was off.
- When one location provider is turned on or off, [`providerschange`](../api/location-manager/providerschange-event.md) is dispatched; read each provider with [`isProviderEnabled()`](../api/location-manager/isproviderenabled.md).

## Working out distance and direction

[`distanceTo()`](../api/a-location/distanceto.md) works out the distance to another point (meters), and [`bearingTo()`](../api/a-location/bearingto.md) the direction toward it (degrees clockwise from north). The other point can be any object with `latitude` and `longitude`:

```js
const store = { latitude: 39.9042, longitude: 116.4074 };
const here = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
console.log('Store is', (here.distanceTo(store) / 1000).toFixed(1), 'km away');
console.log('Direction', here.bearingTo(store).toFixed(1), 'degrees');
```

**Effect**: The console prints `Store is 1065.8 km away` and `Direction -24.1 degrees` (24.1 degrees west of north).

These two methods are computed in JS only; they need no permission and no positioning. In real use, replace `here` with the position you got.

## When something goes wrong

```js
try {
  manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 1000 });
} catch (err) {
  if (err instanceof DOMException && err.name === 'NotAllowedError') console.log('No location permission');
  else if (err instanceof TypeError) console.log('Wrong argument', err.message);
  else throw err;
}
```

**Effect**: Without the location permission it prints `No location permission`.

| What went wrong | Error |
| --- | --- |
| No location permission | `NotAllowedError` (a `DOMException`). `getLastKnownLocation()` and `requestLocationUpdates()` throw on the spot; the `Promise` returned by `getCurrentLocation()` is rejected |
| The provider name isn't in `getProviders()`, or is the empty string | `TypeError`, thrown on the spot; the message lists the providers the phone has |
| `requestLocationUpdates()` without `interval`, or an argument of the wrong type or name | `TypeError`, thrown on the spot |
| An argument below its minimum, such as a negative `interval` | `RangeError`, thrown on the spot |
| An option that exists from Android 12 given on Android 11 | `NotSupportedError` (a `DOMException`), thrown on the spot |

When the user revokes the location permission in the system settings, the system ends the app's process; see [Requesting runtime permissions](permissions.md#the-user-changed-a-permission-in-the-system-settings).

## See also

- [`LocationManager`](../api/location-manager.md): getting positions, receiving positions continuously, the location setting
- [`ALocation`](../api/a-location.md): the quantities of a position, working out distance and direction
- [`LocationChangeEvent`](../api/location-change-event.md): the event object of `locationchange`
- [Requesting runtime permissions](permissions.md)
- [Handling activities and their lifecycle](activities.md): `start`, `stop` and the other activity events
- [Configuring the app](project-config.md#declaring-permissions): declaring permissions in `nacre.config.json`
