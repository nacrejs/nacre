---
type: reference
native: "android.view.accessibility.AccessibilityNodeInfo#setExpandedState"
---

# `View`：`accessibilityExpanded` 属性

**`accessibilityExpanded`** 属性告诉读屏（TalkBack）这个视图是展开的还是收起的：折叠的说明、下拉的菜单、能拉高的底部面板。Android 16 起才有。

## 值

`true`、`false`、`'partial'` 或者 `null`：

| 取值 | 意思 |
| --- | --- |
| `true` | 完全展开 |
| `'partial'` | 展开了一部分：比如拉到一半的底部面板 |
| `false` | 收起了 |
| `null` | 不是能展开的东西，读屏不念展开状态 |

- 可读：是。读回的永远是写进去的值。
- 可写：是。视图自由时也能写，放进页面时交给系统。在页面上时改了，马上告诉读屏。
- 默认值：`null`。
- **Android 16 以前没有这个属性**：`'accessibilityExpanded' in view` 是 `false`，读出来是 `undefined`，写了不生效。要按版本做的，先判断有没有这个属性。
- 只改读屏念的状态，不改视图的样子，也不加操作：读屏的「展开」「收起」两个操作要写进 [`accessibilityActions`](accessibilityactions.md)（`'expand'`、`'collapse'`），在 [`accessibilityaction`](accessibilityaction-event.md) 里自己展开、收起。

### 写错时

不抛异常。

- 不是字符串的值按真假值转换：`1` 得到 `true`，`0` 得到 `false`。写 `undefined` 和写 `null` 一样。
- 除了 `'partial'` 以外的字符串，控制台输出一条警告，值不变：

  ```
  [Nacre] accessibilityExpanded: expected true, false, "partial" or null, got "full", ignored
  ```

## 示例

```js
const faq = new LinearLayout();
const answer = new TextView();
answer.text = '退款会在 3 个工作日内原路退回。';
answer.visibility = 'gone';
faq.addView(answer);
if ('accessibilityExpanded' in faq) faq.accessibilityExpanded = false;
faq.accessibilityActions = [{ action: 'expand' }];
faq.addEventListener('accessibilityaction', (e) => {
  if (e.action !== 'expand' && e.action !== 'collapse') return;
  const open = e.action === 'expand';
  answer.visibility = open ? 'visible' : 'gone';
  if ('accessibilityExpanded' in faq) faq.accessibilityExpanded = open;
  faq.accessibilityActions = [{ action: open ? 'collapse' : 'expand' }];
  e.preventDefault();
});
```

**效果**：读屏停在这一块上时念「已收起」；用户选「展开」之后，说明的文字出现，读屏念「已展开」，操作菜单里换成「收起」。在 Android 16 以前的系统上，只是不念展开状态。

## 对应的 Android API

Java 的 `View` 没有设展开状态的方法：要装一个 `View.AccessibilityDelegate`，在 `onInitializeAccessibilityNodeInfo()` 里调 `AccessibilityNodeInfo.setExpandedState(…)`（Android 16 起）。

| Java | JS |
| --- | --- |
| `EXPANDED_STATE_FULL` | `true` |
| `EXPANDED_STATE_PARTIAL` | `'partial'` |
| `EXPANDED_STATE_COLLAPSED` | `false` |
| `EXPANDED_STATE_UNDEFINED` | `null` |

## 参见

- [`accessibilityActions`](accessibilityactions.md)：`'expand'`、`'collapse'` 两个操作
- [`accessibilityChecked`](accessibilitychecked.md)：勾选状态
- [让读屏念对你的界面](../../guides/accessibility.md#展开和收起)
