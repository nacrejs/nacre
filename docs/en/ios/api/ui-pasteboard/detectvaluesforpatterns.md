---
type: reference
native: "-[UIPasteboard detectValuesForPatterns:completionHandler:]"
---

# `UIPasteboard`: `detectValuesForPatterns()` method

The **`detectValuesForPatterns()`** method recognizes URLs, numbers, phone numbers, and so on in the clipboard's text, and fetches them.

## Syntax

```
detectValuesForPatterns(patterns)
detectValuesForPatterns(patterns, { inItemSet })
```

### Parameters

**`patterns`**

An array of the names of the patterns to recognize; the patterns you can use are the same as for [`detectPatternsForPatterns()`](detectpatternsforpatterns.md#parameters).

**`options.inItemSet`**

An array of item indexes, or `null`, optional. Omitted, only the first item is covered; an array covers those items; `null` covers all items.

### Return value

A `Promise`.

- Without `inItemSet`: fulfills with an object. Each recognized pattern is a key; a pattern that was not recognized has no key. The values are:

  | Pattern | Value |
  | --- | --- |
  | `probableWebURL` | A string |
  | `probableWebSearch` | A string |
  | `number` | A number |
  | `link` | An array of [`DDMatchLink`](../dd-match-link.md) |
  | `phoneNumber` | An array of [`DDMatchPhoneNumber`](../dd-match-phone-number.md) |
  | `emailAddress` | An array of [`DDMatchEmailAddress`](../dd-match-email-address.md) |
  | `postalAddress` | An array of [`DDMatchPostalAddress`](../dd-match-postal-address.md) |
  | `calendarEvent` | An array of [`DDMatchCalendarEvent`](../dd-match-calendar-event.md) |
  | `shipmentTrackingNumber` | An array of [`DDMatchShipmentTrackingNumber`](../dd-match-shipment-tracking-number.md) |
  | `flightNumber` | An array of [`DDMatchFlightNumber`](../dd-match-flight-number.md) |
  | `moneyAmount` | An array of [`DDMatchMoneyAmount`](../dd-match-money-amount.md) |

  When a piece of text has several phone numbers, the array has that many.
- With `inItemSet`: fulfills with an array of objects, one per item, in the order of the indexes.
- When the system fails while recognizing, it rejects with an `NSError` (for example, calling it on an app-created pasteboard instead of [`generalPasteboard`](generalpasteboard.md) fails with `"The pasteboard name … is not valid."`).

### Exceptions

Thrown on the calling line; they do not become a rejected Promise. The same as for [`detectPatternsForPatterns()`](detectpatternsforpatterns.md#exceptions): `patterns` that is not an array, an unrecognized pattern name, or an invalid `inItemSet` throws `TypeError`; an index out of range throws `RangeError`.

## Description

- It fetches the content. When the content comes from another app, a system prompt appears, and the Promise does not fulfill until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading). To know only whether the text looks like something, use [`detectPatternsForPatterns()`](detectpatternsforpatterns.md).
- Pattern detection is only supported on [`generalPasteboard`](generalpasteboard.md); calling it on a named pasteboard created by the app rejects with `NSError`.
- What can be recognized is decided by the system and depends on the language and how the text is written. For example, `https://example.com/x` is recognized as a link, `someone@example.com` as an email address, `$12.50` as 12.5 US dollars, `1 Infinite Loop, Cupertino, CA 95014` as an address, `July 4, 2027 at 3pm` as a date and time, and `42` as the number 42.

## Examples

```js
const pasteboard = UIPasteboard.generalPasteboard;
pasteboard.detectValuesForPatterns(['emailAddress', 'moneyAmount']).then((found) => {
  const email = found.emailAddress === undefined ? undefined : found.emailAddress[0];
  const money = found.moneyAmount === undefined ? undefined : found.moneyAmount[0];
  console.log(email === undefined ? null : email.emailAddress);
  console.log(money === undefined ? null : money.amount + ' ' + money.currency);
});
```

**Result**: When the clipboard holds `'Mail someone@example.com. It costs $12.50.'`, prints `someone@example.com` and `12.5 USD`.

## Corresponding iOS API

`-[UIPasteboard detectValuesForPatterns:completionHandler:]` and `-[UIPasteboard detectValuesForPatterns:inItemSet:completionHandler:]`. The dictionary's keys are pattern names, `NSNumber` is a number, and the subclasses of `DDMatch` are the classes of the same name. The callback is replaced by a Promise.

## See also

- [`DDMatch`](../dd-match.md): the recognized phone numbers, addresses, and so on
- [`detectPatternsForPatterns()`](detectpatternsforpatterns.md): asks only whether the text looks like something, without fetching the content
