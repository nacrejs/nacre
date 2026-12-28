---
type: reference
native: "android.app.NotificationChannel#NotificationChannel"
---

# `NotificationChannel()` 构造函数

**`NotificationChannel()`** 构造函数用一个 `id`、一个名字、一个重要程度和别的设置，创建一个 [`NotificationChannel`](../notification-channel.md)。

创建出来的只是一个值，系统里还没有这个渠道。交给 [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md) 才在系统里建出来。

## 语法

```
new NotificationChannel({ id, name, importance })
new NotificationChannel({ id, name, importance, description, showBadge, lightColor, vibrationPattern, sound })
```

### 参数

值是 `undefined` 的成员当作没给。

**`init.id`**

必填。渠道的 `id`，App 里唯一，比如 `'orders'`。字符串，别的值照 `String()` 转成字符串。不能是空串。见 [`id`](id.md)。

**`init.name`**

必填。用户在系统设置里看到的名字，比如 `'订单'`。字符串，别的值照 `String()` 转成字符串。不能是空串。见 [`name`](name.md)。

**`init.importance`**

必填。重要程度：`'none'`、`'min'`、`'low'`、`'default'`、`'high'` 之一。每个取值的效果见 [`importance`](importance.md)。

**`init.description`**

可选。系统设置里名字下面的说明。字符串，别的值照 `String()` 转成字符串。不给、给 `null` 时是 `null`。见 [`description`](description.md)。

**`init.showBadge`**

可选。桌面上 App 的图标能不能因为这类通知显示一个圆点。照 `Boolean()` 转换，不给是 `true`。见 [`showBadge`](showbadge.md)。

**`init.lightColor`**

可选。通知灯的颜色，32 位 ARGB 整数，比如 `Color.RED`。不给、给 `null` 时是 `null`：不亮灯。见 [`lightColor`](lightcolor.md)。

**`init.vibrationPattern`**

可选。振动的节奏：一组毫秒数，先停多久、再振多久、再停多久……轮流。每个数照 `Number()` 转换，再向零取整，不能是负数。`[]` 是用系统默认的振动方式。不给、给 `null` 时是 `null`：不振动。见 [`vibrationPattern`](vibrationpattern.md)。

**`init.sound`**

可选。提示音的地址，字符串，别的值照 `String()` 转成字符串，不能是空串。给 `null` 是不出声。不给是系统的通知提示音 `'content://settings/system/notification_sound'`。见 [`sound`](sound.md)。

### 返回值

一个新的 `NotificationChannel`，冻结的。每个属性读回这里写的值（转换之后的），没给的是上面写的默认值。[`lockscreenVisibility`](lockscreenvisibility.md) 读出 `null`，[`bypassDnd`](bypassdnd.md) 读出 `false`。

### 异常

**`TypeError`**

- 没传参数：`Failed to construct 'NotificationChannel': 1 argument required, but only 0 present.`
- 参数不是对象，比如一个字符串：`Failed to construct 'NotificationChannel': init must be an object, got "orders"`
- 没给 `id`：`Failed to construct 'NotificationChannel': init.id is required`。没给 `name` 时同样，`id` 换成 `name`。参数是 `null` 或 `undefined` 时也是这一条。
- `id` 是空串：`Failed to construct 'NotificationChannel': init.id is empty`。`name` 同样。
- 没给 `importance`：`Failed to construct 'NotificationChannel': init.importance is required`
- `importance` 不是那五个名字之一：`Failed to construct 'NotificationChannel': init.importance: invalid value "max"`
- `lightColor` 不是有限数字：`Failed to construct 'NotificationChannel': init.lightColor must be a finite ARGB color integer, got "#GGG"`
- `vibrationPattern` 不是数组：`Failed to construct 'NotificationChannel': init.vibrationPattern must be an array of durations, got 100`
- `vibrationPattern` 里有转不成有限数的：`Failed to construct 'NotificationChannel': init.vibrationPattern: expected a finite number, got "x"`
- `sound` 是空串：`Failed to construct 'NotificationChannel': init.sound is empty`

**`RangeError`**

- `vibrationPattern` 里有负数：`Failed to construct 'NotificationChannel': init.vibrationPattern must be between 0 and 9007199254740991, got -1`

## 示例

### 只给必填的

```js
const channel = new NotificationChannel({ id: 'orders', name: '订单', importance: 'high' });
console.log(channel.description, channel.showBadge, channel.vibrationPattern, channel.bypassDnd);
```

**结果**：控制台输出 `null true null false`。

### 一个安静的渠道

```js
const channel = new NotificationChannel({
  id: 'sync',
  name: '同步',
  importance: 'low',
  sound: null,
  showBadge: false,
});
console.log(channel.sound, channel.showBadge);
```

**结果**：控制台输出 `null false`。

### 写错时

```js
try {
  new NotificationChannel({ id: 'orders', name: '订单', importance: /** @type {any} */ ('max') });
} catch (err) {
  if (err instanceof Error) console.log(err.name, err.message);
}
```

**结果**：控制台输出 `TypeError Failed to construct 'NotificationChannel': init.importance: invalid value "max"`。

## 对应的 Android API

`new NotificationChannel(String id, CharSequence name, int importance)`，再调各个 setter。这里一个 init 对象写全。Java 的重要程度是 `NotificationManager.IMPORTANCE_HIGH` 这类整数，这里是 `'high'` 这类字符串；Java 的 `IMPORTANCE_MAX` 没有用，这里没有。Java 的 `setLockscreenVisibility()`、`setBypassDnd()` 在 init 里没有对应的成员：这两个设置由系统和用户定，见 [`lockscreenVisibility`](lockscreenvisibility.md)、[`bypassDnd`](bypassdnd.md)。

## 参见

- [`NotificationChannel`](../notification-channel.md)
- [`createNotificationChannel()`](../notification-manager/createnotificationchannel.md)：在系统里建出来
