---
type: reference
native: "android.app.Notification.Builder#addExtras"
---

# `ANotification`：`data` 属性

**`data`** 只读属性是随通知带着的数据：用户点了这条通知、点了它的按钮、把它划掉时，事件对象的 [`data`](../notification-event/data.md) 就是它。App 用它知道这条通知说的是哪个订单、哪个会话。

## 值

构造时给的数据的一份拷贝：字符串、有限的数、布尔、数组或普通对象；或者 `null`。

- 可读：是。**每次读都是新的一份**：`n.data !== n.data`（数据是对象或数组时）。改读到的那一份不影响通知。
- 可写：否。给它赋值抛 `TypeError`。
- 默认 `null`：没有数据。构造时给 `null` 或 `undefined` 也是 `null`。
- 存进去的是构造那一刻的值：之后再改传进去的那个对象，`data` 不变。
- 对象里值是 `undefined` 的属性当作没写：给 `{ a: undefined, b: 1 }` 读回 `{ b: 1 }`。
- 通知发出去之后，同样的数据出现在 [`notificationclick`](../application/notificationclick-event.md)、[`notificationclose`](../application/notificationclose-event.md) 的事件对象上，和 [`activeNotifications`](../notification-manager/activenotifications.md) 里。
- 数据跟着通知存在系统里：App 的进程没了之后用户再点这条通知，事件里还有它。

放能找到内容的编号（订单号、会话 id），点开时按编号去取最新的内容；不要放整份内容，通知可能过了很久才被点。

### 写错时

数据里有不能带的值，构造时抛 [`DOMException`](../dom-exception.md)，`name` 是 `'DataCloneError'`。信息的开头是出问题的位置，`data` 后面接着对象的属性名（`.f`）或数组的下标（`[1]`）：

| 带了什么 | 信息 |
| --- | --- |
| 函数 | `data.f: function cannot be attached to a notification; only strings, finite numbers, booleans, arrays and plain objects of those` |
| Symbol、BigInt | 同上，`function` 换成 `symbol`、`bigint` |
| `NaN`、`Infinity` | `data.n: NaN and Infinity cannot be attached to a notification` |
| `Date`、`Map`、自己的类的实例、视图 | `data.at: only plain objects can be attached to a notification, got Date`，`got` 后面是它的类名 |
| 对象或数组里的 `null`，比如 `{ a: null }` | `data.a: null cannot be attached to a notification; only strings, finite numbers, booleans, arrays and plain objects of those` |
| 数组里的 `undefined` | `data[1]: undefined cannot be attached to a notification; only …`，后半句同上 |
| 含不成对的代理项的字符串，比如 `'a\ud800'` | `data: strings with an unpaired surrogate cannot be attached to a notification` |
| 自己引用自己的对象，比如 `o.self = o` | `data.self: circular structures cannot be attached to a notification` |

整个 `data` 是 `null` 不算写错，是没有数据。

## 示例

### 带上订单号

```js
const n = new ANotification({ channelId: 'orders', contentTitle: '订单已发货', data: { order: 'A-1024', step: 2 } });
const copy = /** @type {{ order: string, step: number }} */ (n.data);
copy.step = 3;
console.log(JSON.stringify(n.data));
```

**结果**：控制台输出 `{"order":"A-1024","step":2}`：改读到的那一份不影响通知。

### 带了不能带的值

```js
try {
  new ANotification({ channelId: 'orders', data: { at: new Date() } });
} catch (err) {
  if (err instanceof DOMException) console.log(err.name, err.message);
}
```

**结果**：控制台输出 `DataCloneError data.at: only plain objects can be attached to a notification, got Date`。时间要带成数：`data: { at: Date.now() }`。

## 对应的 Android API

`Notification.Builder.addExtras(Bundle)`，再在点通知的意图里带回来。Java 要自己往 `Bundle` 和 `Intent` 的 extras 里按类型放值、取值；这里给一个 JS 的值，事件里拿回同样的值。

## 参见

- [`NotificationEvent.data`](../notification-event/data.md)
- [`notificationclick`](../application/notificationclick-event.md)
