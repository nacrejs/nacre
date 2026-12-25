---
type: reference
native: "-[UIPasteboard detectValuesForPatterns:completionHandler:]"
---

# `UIPasteboard`：`detectValuesForPatterns()` 方法

**`detectValuesForPatterns()`** 方法认出剪贴板文字里的网址、数字、电话号码这些，并取出它们。

## 语法

```
detectValuesForPatterns(patterns)
detectValuesForPatterns(patterns, { inItemSet })
```

### 参数

**`patterns`**

要认的模式名的数组，可以写的模式和 [`detectPatternsForPatterns()`](detectpatternsforpatterns.md#参数) 一样。

**`options.inItemSet`**

条目下标的数组，或者 `null`，可选。不传只看第一条；传数组看这几条；传 `null` 看全部条目。

### 返回值

`Promise`。

- 不传 `inItemSet`：兑现成一个对象。认出来的模式是它的键，没认出来的模式没有这个键。值是：

  | 模式 | 值 |
  | --- | --- |
  | `probableWebURL` | 字符串 |
  | `probableWebSearch` | 字符串 |
  | `number` | 数 |
  | `link` | [`DDMatchLink`](../dd-match-link.md) 的数组 |
  | `phoneNumber` | [`DDMatchPhoneNumber`](../dd-match-phone-number.md) 的数组 |
  | `emailAddress` | [`DDMatchEmailAddress`](../dd-match-email-address.md) 的数组 |
  | `postalAddress` | [`DDMatchPostalAddress`](../dd-match-postal-address.md) 的数组 |
  | `calendarEvent` | [`DDMatchCalendarEvent`](../dd-match-calendar-event.md) 的数组 |
  | `shipmentTrackingNumber` | [`DDMatchShipmentTrackingNumber`](../dd-match-shipment-tracking-number.md) 的数组 |
  | `flightNumber` | [`DDMatchFlightNumber`](../dd-match-flight-number.md) 的数组 |
  | `moneyAmount` | [`DDMatchMoneyAmount`](../dd-match-money-amount.md) 的数组 |

  一段文字里有几个电话号码，数组里就有几个。
- 传了 `inItemSet`：兑现成对象的数组，每条一个，顺序和下标一样。
- 系统认的时候失败，拒绝成 `NSError`（例如在 App 自建的剪贴板而不是 [`generalPasteboard`](generalpasteboard.md) 上调用时，会失败并报 `"The pasteboard name … is not valid."`）。

### 异常

在调用的那一行就抛，不变成拒绝的 Promise。和 [`detectPatternsForPatterns()`](detectpatternsforpatterns.md#异常) 一样：`patterns` 不是数组、有不认识的模式名、`inItemSet` 写错抛 `TypeError`，下标超出范围抛 `RangeError`。

## 说明

- 它要取内容。内容来自别的 App 时会弹出系统提示，用户回应之前 Promise 不兑现。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。只想知道像不像，用 [`detectPatternsForPatterns()`](detectpatternsforpatterns.md)。
- 模式识别只支持 [`generalPasteboard`](generalpasteboard.md)；在 App 自己建的命名剪贴板上调用会拒绝成 `NSError`。
- 认得出什么由系统决定，跟语言和写法有关。例如：`https://example.com/x` 会被认成链接，`someone@example.com` 是邮箱，`$12.50` 是 12.5 美元，`1 Infinite Loop, Cupertino, CA 95014` 是地址，`July 4, 2027 at 3pm` 是日期和时间，`42` 是数 42。

## 示例

```js
const pasteboard = UIPasteboard.generalPasteboard;
pasteboard.detectValuesForPatterns(['emailAddress', 'moneyAmount']).then((found) => {
  const email = found.emailAddress === undefined ? undefined : found.emailAddress[0];
  const money = found.moneyAmount === undefined ? undefined : found.moneyAmount[0];
  console.log(email === undefined ? null : email.emailAddress);
  console.log(money === undefined ? null : money.amount + ' ' + money.currency);
});
```

**结果**：剪贴板里是 `'Mail someone@example.com. It costs $12.50.'` 时，先输出 `someone@example.com`，再输出 `12.5 USD`。

## 对应的 iOS API

`-[UIPasteboard detectValuesForPatterns:completionHandler:]` 和 `-[UIPasteboard detectValuesForPatterns:inItemSet:completionHandler:]`。字典的键是模式名，`NSNumber` 是数，`DDMatch` 的子类是同名的类。回调换成了 Promise。

## 参见

- [`DDMatch`](../dd-match.md)：认出来的电话号码、地址这些
- [`detectPatternsForPatterns()`](detectpatternsforpatterns.md)：不取内容，只问像不像
