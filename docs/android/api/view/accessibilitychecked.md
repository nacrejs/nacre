---
type: reference
native: "android.view.accessibility.AccessibilityNodeInfo#setChecked"
---

# `View`：`accessibilityChecked` 属性

**`accessibilityChecked`** 属性告诉读屏（TalkBack）这个视图勾没勾上。用视图拼出来的复选框、开关、单选按钮，靠它让读屏念出「已勾选」「未勾选」。

## 值

`true`、`false`、`'partial'` 或者 `null`：

| 取值 | 意思 |
| --- | --- |
| `true` | 勾上了（开关是开着的） |
| `false` | 没勾上 |
| `'partial'` | 勾上了一部分：比如「全选」下面只选了几项。Android 16 起才有 |
| `null` | 不是能勾选的东西，读屏不念勾选状态 |

- 可读：是。读回的永远是写进去的值。
- 可写：是。视图自由时也能写，放进页面时交给系统。在页面上时改了，马上告诉读屏。
- 默认值：`null`。
- 只改读屏念的状态，不改视图的样子：勾选框画成什么样由 App 自己画。用户点了之后，App 改样子的同时把这个属性也改掉。
- 一般和 [`accessibilityRole`](accessibilityrole.md) 一起用：类型是 `'checkbox'` 时，读屏念「已选中」「未选中」「部分选中」；类型是 `'switch'` 时念「开启」「关闭」。

### 写错时

不抛异常。

- 不是字符串的值按真假值转换：`1` 得到 `true`，`0` 得到 `false`。写 `undefined` 和写 `null` 一样。
- 除了 `'partial'` 以外的字符串，包括 `'true'` 和 `'false'`，控制台输出一条警告，值不变：

  ```
  [Nacre] accessibilityChecked: expected true, false, "partial" or null, got "mixed", ignored
  ```

- Android 16 以前写 `'partial'`，控制台输出一条警告，值不变：

  ```
  [Nacre] accessibilityChecked: "partial" needs Android 16 or later, ignored
  ```

## 示例

```js
const agree = new TextView();
agree.text = '同意用户协议';
agree.accessibilityRole = 'checkbox';
agree.accessibilityChecked = false;
agree.addEventListener('click', () => {
  agree.accessibilityChecked = !agree.accessibilityChecked;
  console.log(agree.accessibilityChecked);
});
```

**效果**：放进页面后，读屏停在这一行上时念「未选中，同意用户协议，复选框」；用户点两下，控制台输出 `true`，读屏念「已选中」。

## 对应的 Android API

Java 的 `View` 没有设勾选状态的方法：`CheckBox`、`Switch` 这些类自己在 `onInitializeAccessibilityNodeInfo()` 里调 `AccessibilityNodeInfo.setCheckable(true)` 和 `setChecked(…)`。别的视图要装一个 `View.AccessibilityDelegate` 自己调。`'partial'` 是 Android 16 起的 `AccessibilityNodeInfo.CHECKED_STATE_PARTIAL`；更老的系统上 `setChecked()` 只收真假。

## 参见

- [`accessibilityRole`](accessibilityrole.md)：读屏当它是什么
- [`stateDescription`](statedescription.md)：自己写状态的文字
- [让读屏念对你的界面](../../guides/accessibility.md#说明它是什么)
