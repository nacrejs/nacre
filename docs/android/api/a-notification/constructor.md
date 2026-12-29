---
type: reference
native: "android.app.Notification.Builder#Builder"
---

# `ANotification()` 构造函数

**`ANotification()`** 构造函数用一个 options 对象创建一条通知的内容 [`ANotification`](../a-notification.md)。

创建出来的只是一个值，还没有发出去。交给 [`notify()`](../notification-manager/notify.md) 才显示出来。

## 语法

```
new ANotification({ channelId })
new ANotification({ channelId, contentTitle, contentText, actions, data, … })
```

### 参数

只有 `channelId` 必须给。值是 `undefined` 的成员当作没给。每个成员的效果见它的属性页。

**`options.channelId`**

必填。发到哪个渠道：渠道的 `id`。字符串，别的值照 `String()` 转成字符串，不能是空串。建 `ANotification` 时不检查渠道在不在，`notify()` 时才检查。见 [`channelId`](channelid.md)。

**`options.contentTitle`**、**`options.contentText`**、**`options.subText`**

可选。标题、正文、App 名字旁边的一小段文字。字符串，别的值照 `String()` 转成字符串。不给、给 `null` 时是 `null`。见 [`contentTitle`](contenttitle.md)、[`contentText`](contenttext.md)、[`subText`](subtext.md)。

**`options.smallIcon`**、**`options.largeIcon`**

可选。一个 [`Bitmap`](../bitmap.md)。不给、给 `null` 时是 `null`；`smallIcon` 是 `null` 时用 App 的图标。见 [`smallIcon`](smallicon.md)、[`largeIcon`](largeicon.md)。

**`options.autoCancel`**、**`options.ongoing`**、**`options.onlyAlertOnce`**

可选。照 `Boolean()` 转换，不给是 `false`。见 [`autoCancel`](autocancel.md)、[`ongoing`](ongoing.md)、[`onlyAlertOnce`](onlyalertonce.md)。

**`options.when`**

可选。一个时刻，毫秒，从 1970 年 1 月 1 日（UTC）算起，和 `Date.now()` 同一个钟。照 `Number()` 转换，要是有限的数。不给、给 `null` 时是 `null`：发出去的那一刻。见 [`when`](when.md)。

**`options.showWhen`**

可选。通知上显不显示 `when` 那个时刻。照 `Boolean()` 转换，不给是 `false`。见 [`showWhen`](showwhen.md)。

**`options.category`**

可选。类别，比如 `'msg'`、`'alarm'`。字符串，别的值照 `String()` 转成字符串。不给、给 `null` 时是 `null`。见 [`category`](category.md)。

**`options.color`**

可选。强调色，一个 32 位 ARGB 整数（例如 `Color.BLUE`）。不给、给 `null` 时是 `null`。见 [`color`](color.md)。

**`options.number`**

可选。这条通知代表几件事，一个 32 位整数。照 `Number()` 转换，再向零取整。不给是 `0`。见 [`number`](number.md)。

**`options.visibility`**

可选。锁屏上显示多少：`'public'`、`'private'`、`'secret'` 之一。不给是 `'private'`。见 [`visibility`](visibility.md)。

**`options.publicVersion`**

可选。另一个 `ANotification`，在锁屏上代替这一条显示。不给、给 `null` 时是 `null`。见 [`publicVersion`](publicversion.md)。

**`options.timeoutAfter`**

可选。过多少毫秒自动消失，一个不小于 1 的整数。照 `Number()` 转换，再向零取整。不给、给 `null` 时是 `null`：不自动消失。见 [`timeoutAfter`](timeoutafter.md)。

**`options.progress`**

可选。进度条：`{ max, progress, indeterminate }`。`max` 必须给，是 0 到 2147483647 的整数；`progress` 是 0 到 `max` 的整数，不给是 `0`；两个数都照 `Number()` 转换、向零取整。`indeterminate` 照 `Boolean()` 转换，不给是 `false`。不给、给 `null` 时没有进度条。见 [`progress`](progress.md)。

**`options.style`**

可选。展开之后的样子，三种之一：

| 写法 | 展开之后 |
| --- | --- |
| `{ type: 'bigText', bigText }` | 显示完整的一段长文字 |
| `{ type: 'bigPicture', bigPicture }` | 显示一张大图，`bigPicture` 是一个 `Bitmap`，必须给 |
| `{ type: 'inbox', lines }` | 显示几行文字，`lines` 是字符串的数组 |

三种都可以再带 `bigContentTitle`（展开之后的标题）和 `summaryText`（展开之后底下的一行），字符串或 `null`。不给、给 `null` 时没有样式。见 [`style`](style.md)。

**`options.actions`**

可选。通知上的按钮，最多 3 个。一个数组，每项是 `{ id, title }`：`id` 是点了之后事件里的 [`action`](../notification-event/action.md)，`title` 是按钮上的字，两个都必须给，是不空的字符串，别的值照 `String()` 转成字符串。不给是空数组。见 [`actions`](actions.md)。

**`options.data`**

可选。点通知、划掉通知时带回来的数据：字符串、有限的数、布尔、数组和普通对象，数组和对象里面也只能是这几种。对象里值是 `undefined` 的属性当作没写。不给、给 `null` 时是 `null`。见 [`data`](data.md)。

### 返回值

一个新的 `ANotification`，冻结的。每个属性读回这里写的值（转换之后的），没给的是上面写的默认值。

### 异常

抛异常时什么都没建出来。

**`TypeError`**

- 没传参数：`Failed to construct 'ANotification': 1 argument required, but only 0 present.`
- 参数不是对象，比如一个字符串：`Failed to construct 'ANotification': options must be an object, got "orders"`
- 没给 `channelId`：`Failed to construct 'ANotification': options.channelId is required`。参数是 `null` 或 `undefined` 时也是这一条。
- `channelId` 是空串：`Failed to construct 'ANotification': options.channelId is empty`
- `smallIcon` 不是 `Bitmap`：`Failed to construct 'ANotification': options.smallIcon must be a Bitmap, got Object`。`largeIcon` 同样。
- `when` 转不成有限的数：`Failed to construct 'ANotification': options.when must be a finite number, got "today"`
- `color` 不是有限数字：`Failed to construct 'ANotification': options.color must be a finite ARGB color integer, got "#GGG"`
- `number`、`timeoutAfter` 转不成有限的数：比如 `Failed to construct 'ANotification': options.number: expected a finite number, got "x"`
- `visibility` 不是那三个名字之一：`Failed to construct 'ANotification': options.visibility: invalid value "hidden"`
- `publicVersion` 不是 `ANotification`：`Failed to construct 'ANotification': options.publicVersion must be an ANotification, got Object`
- `progress` 不是对象：`Failed to construct 'ANotification': options.progress must be an object, got 50`
- `progress` 没给 `max`，或者 `max`、`progress` 转不成有限的数：比如 `Failed to construct 'ANotification': options.progress.max: expected a finite number, got undefined`
- `style` 不是对象：`Failed to construct 'ANotification': options.style must be an object, got "bigText"`
- `style.type` 不是那三种之一：`Failed to construct 'ANotification': options.style: unknown style "media"`
- `bigPicture` 样式没给图：`Failed to construct 'ANotification': options.style.bigPicture is required`；给的不是 `Bitmap`：`Failed to construct 'ANotification': options.style.bigPicture must be a Bitmap, got Object`
- `inbox` 样式的 `lines` 不是数组：`Failed to construct 'ANotification': options.style.lines must be an array of strings, got undefined`
- `actions` 不是数组：`Failed to construct 'ANotification': options.actions must be an array, got "reply"`
- 某个按钮不是对象：`Failed to construct 'ANotification': an action must be an object, got "reply"`
- 某个按钮没给 `id`：`Failed to construct 'ANotification': action.id is required`；`id` 是空串：`Failed to construct 'ANotification': action.id is empty`。`title` 同样。

**`RangeError`**

- `actions` 超过 3 个：`Failed to construct 'ANotification': at most 3 actions, got 4`
- `number` 超出 32 位整数的范围：`Failed to construct 'ANotification': options.number must be between -2147483648 and 2147483647, got 2147483648`
- `timeoutAfter` 小于 1：`Failed to construct 'ANotification': options.timeoutAfter must be between 1 and 9007199254740991, got 0`
- `progress.max` 是负数或者太大：`Failed to construct 'ANotification': options.progress.max must be between 0 and 2147483647, got -1`
- `progress.progress` 不在 0 到 `max` 之间：`Failed to construct 'ANotification': options.progress.progress must be between 0 and 100, got 150`（`max` 是 100 时）

**[`DOMException`](../dom-exception.md)**

- `name` 是 `'DataCloneError'`：`data` 里有不能带的值。信息见 [`data`](data.md#写错时)。

## 示例

### 只给必填的

```js
const n = new ANotification({ channelId: 'orders' });
console.log(n.contentTitle, n.autoCancel, n.visibility, n.number, n.actions.length, n.data);
```

**结果**：控制台输出 `null false private 0 0 null`。

### 写错时

```js
try {
  new ANotification({
    channelId: 'orders',
    actions: [
      { id: 'a', title: '一' }, { id: 'b', title: '二' },
      { id: 'c', title: '三' }, { id: 'd', title: '四' },
    ],
  });
} catch (err) {
  if (err instanceof Error) console.log(err.name, err.message);
}
```

**结果**：控制台输出 `RangeError Failed to construct 'ANotification': at most 3 actions, got 4`。

## 对应的 Android API

`new Notification.Builder(Context, String channelId)`，再调各个 setter，最后 `build()`。这里一个 options 对象写全，构造出来就是建好的通知。点通知、划掉通知的意图（`setContentIntent()`、`setDeleteIntent()`）运行时自己设，不在 options 里。

## 参见

- [`ANotification`](../a-notification.md)
- [`notify()`](../notification-manager/notify.md)：发出去
