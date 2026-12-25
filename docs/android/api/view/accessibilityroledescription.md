---
type: reference
native: "androidx.core.view.accessibility.AccessibilityNodeInfoCompat#setRoleDescription"
---

# `View`：`accessibilityRoleDescription` 属性

**`accessibilityRoleDescription`** 属性是读屏（TalkBack）念这个视图「是什么」时用的词，换掉 [`accessibilityRole`](accessibilityrole.md) 那张表里类型自己的说法。表里没有的类型（标签页、链接、卡片），用它念出来。

## 值

字符串或者 `null`。

- 可读：是。读回的永远是写进去的值。
- 可写：是。视图自由时也能写，放进页面时交给系统。在页面上时改了，马上告诉读屏。
- 默认值：`null`，读屏用类型自己的说法。
- 只改读屏念的那个词，不改读屏怎么对待这个视图：写成「链接」的视图，读屏还是按 `accessibilityRole` 的类型处理。

### 写错时

不抛异常，也没有警告。

- 不是字符串的值按字符串转换（`String()`）：`5` 得到 `'5'`。
- 写 `undefined` 和写 `null` 一样。
- 空串 `''` 原样存着，读回 `''`。

## 示例

```js
const tab = new TextView();
tab.text = '账单';
tab.accessibilityRole = 'button';
tab.accessibilityRoleDescription = '标签页';
console.log(tab.accessibilityRoleDescription);
```

**效果**：控制台输出 `标签页`。放进页面后，读屏停在这一项上时念「账单，标签页」，不念「按钮」。

## 对应的 Android API

Java 的 `View` 和 `AccessibilityNodeInfo` 都没有设这个词的方法。AndroidX 的 `AccessibilityNodeInfoCompat.setRoleDescription()` 把它放在节点的附加数据里，读屏从那里读；要装一个 `View.AccessibilityDelegate`，在 `onInitializeAccessibilityNodeInfo()` 里调。

## 参见

- [`accessibilityRole`](accessibilityrole.md)：读屏当它是什么
- [`contentDescription`](contentdescription.md)：读屏念的名字
- [让读屏念对你的界面](../../guides/accessibility.md#说明它是什么)
