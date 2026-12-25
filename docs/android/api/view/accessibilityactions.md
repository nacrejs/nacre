---
type: reference
native: "android.view.accessibility.AccessibilityNodeInfo#addAction"
---

# `View`：`accessibilityActions` 属性

**`accessibilityActions`** 属性列出读屏（TalkBack）在这个视图上提供的操作。用读屏的用户看不见屏幕，靠滑动和读屏的「操作」菜单来做事：列表里一行的「删除」「归档」、卡片的「展开」，都可以放进这张表，用户在菜单里选了，视图上派发 [`accessibilityaction`](accessibilityaction-event.md) 事件。系统自己加的操作，也可以在这张表里拿掉。

## 值

一个数组，每一项是下面三种之一：

| 写法 | 是什么 |
| --- | --- |
| `{ action, label }` | 一个**标准操作**：`action` 是下表的名字之一。`label` 是读屏念这个操作时用的词，可以不写，不写是 `null`，读屏用它自己的说法 |
| `{ action, remove: true }` | **拿掉**一个系统自己加的标准操作：读屏不再提供它。不能写 `label` |
| `{ custom, label }` | App 自己的**自定义操作**：`custom` 是 App 起的名字，非空的字符串，读屏不念它，事件里用它认出是哪个操作。`label` 必须写，是读屏在操作菜单里念的词 |

标准操作的名字：

| 名字 | 操作 |
| --- | --- |
| `'click'` | 点一下 |
| `'longClick'` | 长按 |
| `'contextClick'` | 打开右键菜单那一类的上下文菜单 |
| `'pressAndHold'` | 按住不放 |
| `'focus'`、`'clearFocus'` | 拿到、放掉输入焦点 |
| `'select'`、`'clearSelection'` | 选中、取消选中 |
| `'accessibilityFocus'`、`'clearAccessibilityFocus'` | 读屏的焦点移到这里、离开这里 |
| `'expand'`、`'collapse'` | 展开、收起 |
| `'dismiss'` | 关掉 |
| `'copy'`、`'cut'`、`'paste'` | 复制、剪切、粘贴 |
| `'imeEnter'` | 按输入法的动作键 |
| `'scrollForward'`、`'scrollBackward'` | 往后、往前滚 |
| `'scrollUp'`、`'scrollDown'`、`'scrollLeft'`、`'scrollRight'` | 往一个方向滚 |
| `'pageUp'`、`'pageDown'`、`'pageLeft'`、`'pageRight'` | 往一个方向翻一页 |
| `'showOnScreen'` | 滚到看得见的地方 |
| `'showTooltip'`、`'hideTooltip'` | 显示、藏起长按的提示 |
| `'dragStart'`、`'dragDrop'`、`'dragCancel'` | 开始拖、放下、取消拖。Android 12L（API 32）起才有 |
| `'showTextSuggestions'` | 显示文字的建议。Android 13 起才有 |

下面这些操作带参数，参数在事件的 [`arguments`](../accessibility-action-event/arguments.md) 里：

| 名字 | 操作 |
| --- | --- |
| `'setProgress'` | 把滑块、进度条调到一个值 |
| `'setText'` | 把文字改成别的 |
| `'setSelection'` | 选中一段文字，或者去掉选区 |
| `'scrollToPosition'` | 滚到列表、表格的某一行某一列 |
| `'moveWindow'` | 把窗口挪到屏幕上的某个位置 |
| `'nextAtMovementGranularity'`、`'previousAtMovementGranularity'` | 按字、词、行、段、页在文字里往后、往前移 |
| `'nextHtmlElement'`、`'previousHtmlElement'` | 在网页里跳到下一个、上一个某种元素 |
| `'scrollInDirection'` | 往一个方向滚。Android 14 起才有 |

`'pressAndHold'` 和六个滚动的操作（`'scrollForward'` 这些）也可以带参数：按住多久、滚多远。

不在表里的：`'setExtendedSelection'`，它的参数是别的视图里文字的位置。

- 可读：是。读回一个冻结的数组，每一项也是冻结的对象，`label` 没写的是 `null`。没写过新的值时，每次读到同一个数组。
- 可写：是。视图自由时也能写，放进页面时交给系统。写进去的是一份副本：之后改原来的数组不影响它。
- 默认值：空数组。
- 写一次换掉整张表；写空数组是清空。
- 视图自己就有的操作（能点的视图有 `'click'`）不写也在。写进表里只是换掉读屏念的词。
- 拿掉的操作只是读屏不提供了，视图照样会做：代码调 [`performAccessibilityAction()`](performaccessibilityaction.md) 照样做得成，手指点也照样派发 [`click`](click-event.md)。拿掉 `'click'`、`'longClick'`、`'contextClick'` 时，读屏也不再把视图当成能点、能长按、能打开上下文菜单的；拿掉了全部滚动的操作（`'scrollForward'`、`'scrollBackward'`、四个方向、四个翻页、`'scrollToPosition'`、`'scrollInDirection'`）时，读屏也不再把它当成能滚的。
- 拿掉一个视图本来就没有的操作，什么都不发生。
- 表里的标准操作视图本来不会做（比如普通的视图上的 `'expand'`），App 要监听 [`accessibilityaction`](accessibilityaction-event.md) 自己做，并调 `preventDefault()` 告诉系统已经做了。
- 同一张表里，同一个标准名、同一个自定义名只能出现一次，加上和拿掉也算同一个名字。标准名和自定义名一样不算重复。
- 读屏的操作菜单里只列自定义操作。标准操作写的 `label` 不进菜单，读屏把它念在这个操作的提示里，换掉原来的说法：`'longClick'` 写「查看详情」，念「连按两次并按住可以查看详情」。

### 写错时

标准操作的名字不认识（拼错了，或者是这一版系统没有的名字），不抛异常。控制台输出一条警告，列出这一版系统上全部可用的名字，**整次写入不生效**，值不变：

```
[Nacre] accessibilityActions[0].action has no value "clik"; expected one of: accessibilityFocus / clearAccessibilityFocus / …, ignored
```

形状不对的抛 `TypeError`，值不变：

| 写了什么 | 报错 |
| --- | --- |
| 不是数组（`null`、一个对象） | `accessibilityActions: expected an array of actions, got null` |
| 一项不是对象 | `accessibilityActions[0]: expected an object { action, label } or { custom, label }, got "click"` |
| 一项 `action` 和 `custom` 都写了 | `accessibilityActions[0]: give either action or custom, not both` |
| 一项两个都没写 | `accessibilityActions[0]: give either action or custom` |
| `custom` 是空串 | `accessibilityActions[0]: custom must not be empty` |
| 自定义操作没写 `label` 或者是空串 | `accessibilityActions[0]: custom action "delete" needs a label` |
| 同一个名字写了两次 | `accessibilityActions[1]: action "click" is already in the list` |
| 拿掉的操作写了 `label` | `accessibilityActions[0]: a removed action takes no label` |
| 自定义操作写了 `remove: true` | `accessibilityActions[0]: only standard actions can be removed` |

`label` 和 `custom` 按字符串转换（`String()`），`5` 得到 `'5'`；`remove` 按真假值转换，`remove: false` 和没写一样。

## 示例

```js
const row = new TextView();
row.text = '周五的会议纪要';
row.accessibilityActions = [
  { custom: 'archive', label: '归档' },
  { custom: 'delete', label: '删除' },
];
row.addEventListener('accessibilityaction', (e) => {
  if (e.custom === 'archive') console.log('归档了');
  if (e.custom === 'delete') console.log('删除了');
});
console.log(JSON.stringify(row.accessibilityActions));
```

**效果**：控制台输出 `[{"custom":"archive","label":"归档"},{"custom":"delete","label":"删除"}]`。放进页面后，读屏停在这一行上时，用户打开读屏的操作菜单，看到「归档」和「删除」，选「删除」，控制台输出「删除了」。

```js
const card = new LinearLayout();
card.accessibilityActions = [{ action: 'longClick', label: '显示菜单' }];
```

**效果**：读屏念长按这个操作时，把「长按」换成「显示菜单」。

```js
const banner = new TextView();
banner.text = '新版本已经发布';
banner.addEventListener('click', () => console.log('点了'));
banner.accessibilityActions = [{ action: 'click', remove: true }];
```

**效果**：手指点这一行，控制台照样输出「点了」；读屏不再提示「点两下即可激活」，读屏结构里它也不再是能点的。

## 对应的 Android API

Java 的 `View` 没有设操作的方法：要装一个 `View.AccessibilityDelegate`，在 `onInitializeAccessibilityNodeInfo()` 里调 `info.addAction(new AccessibilityAction(id, label))`，再在 `performAccessibilityAction()` 里按 id 处理。

| Java | JS |
| --- | --- |
| `AccessibilityAction.ACTION_LONG_CLICK` | `{ action: 'longClick' }` |
| `new AccessibilityAction(AccessibilityNodeInfo.ACTION_LONG_CLICK, "显示菜单")` | `{ action: 'longClick', label: '显示菜单' }` |
| `new AccessibilityAction(R.id.delete, "删除")` | `{ custom: 'delete', label: '删除' }` |
| `info.removeAction(AccessibilityAction.ACTION_CLICK)`，再 `info.setClickable(false)` | `{ action: 'click', remove: true }` |

自定义操作在 Java 里用一个整数 id 认，要自己在资源里登记；这里用 App 起的名字，id 由运行时发。

## 参见

- [`accessibilityaction`](accessibilityaction-event.md)：用户做了一个操作
- [`performAccessibilityAction()`](performaccessibilityaction.md)：用代码做一个操作
- [让读屏念对你的界面](../../guides/accessibility.md#给读屏加操作)
