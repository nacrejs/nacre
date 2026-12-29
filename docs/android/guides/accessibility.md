# 让读屏念对你的界面

这一篇讲怎么让用读屏的用户也能用你的 App：给视图设读屏念的名字、类型和状态，念出选中的标签、展开的内容、滑块的值和列表里的位置，标出标题，给读屏加操作，把几个视图并成一处，跳过装饰，处理浮层，让变化被念出来，调整阅读顺序，以及知道读屏开没开。

**读屏**（TalkBack）是 Android 自带的屏幕阅读器，给看不清屏幕的用户用。它开着时，用户的手指摸到屏幕上的哪个视图，读屏就停在那里，把它念出来；点两下才是点击。读屏停下来的地方叫**停留点**。

## 推荐的做法

- **只有图标、没有文字的按钮，一定写 `contentDescription`。** 否则读屏没有字可念。名字说它是什么（「刷新余额」），不写「按钮」这类类型。
- **用视图拼的按钮、开关、复选框，写 `accessibilityRole`；能勾选的再写 `accessibilityChecked`，变了自己更新。** 读屏才知道它是什么、勾没勾上。
- **别的会变的状态写 `stateDescription`，变了自己更新。** 它不会跟着界面变。
- **选中的标签写 `isSelected`，折叠的内容写 `accessibilityExpanded`，用视图拼的滑块写 `accessibilityRangeInfo`。** 读屏有现成的念法，不用自己拼成 `stateDescription`。
- **只有滑动、拖动才做得到的事（滑开删除、拖动排序），在 `accessibilityActions` 里给一个操作。** 读屏的用户做不了这些手势。
- **由几段文字拼成的一行，在外层写 `isScreenReaderFocusable = true`。** 读屏停一次就念完一行。
- **浮层出现时，后面的内容写 `importantForAccessibility = 'noHideDescendants'`，浮层写 `accessibilityPaneTitle`。** 关掉时改回来。
- **读屏开着时，不让东西自己动、自己消失。** 用 `application.accessibilityManager` 判断读屏开没开，用 `getRecommendedTimeoutMillis()` 算提示该留多久。

## 第一个例子

从空白 App 开始，做一个有标题、余额和刷新按钮的页面，让读屏把每一样都念对。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  page.setPadding(48, 32, 48, 32);

  const title = new TextView(activity);
  title.text = '我的账户';
  title.setTextSize(0, 72);
  title.isAccessibilityHeading = true;

  const row = new LinearLayout(activity);
  row.orientation = 'horizontal';
  row.isScreenReaderFocusable = true;
  const label = new TextView(activity);
  label.text = '余额';
  const amount = new TextView(activity);
  amount.text = '¥ 1,280.00';
  const amountParams = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  amountParams.setMargins(16, 0, 0, 0);
  row.addView(label);
  row.addView(amount, amountParams);

  const refresh = new TextView(activity);
  refresh.text = '↻';
  refresh.setTextSize(0, 64);
  refresh.contentDescription = '刷新余额';
  refresh.accessibilityRole = 'button';

  const status = new TextView(activity);
  status.accessibilityLiveRegion = 'polite';

  refresh.addEventListener('click', () => {
    amount.text = '¥ 1,300.00';
    status.text = '余额已更新';
  });

  page.addView(title);
  page.addView(row);
  page.addView(refresh);
  page.addView(status);
  activity.setContentView(page);

  page.addEventListener('insetschange', (ev) => {
    const top = ev.insets.getInsets(WindowInsetsType.systemBars()).top;
    page.setPadding(48, top + 32, 48, 32);
  });
});
```

**效果**

- 屏幕上从上到下是标题「我的账户」、一行「余额 ¥ 1,280.00」、一个 ↻ 符号；点 ↻ 后，余额变成 ¥ 1,300.00，下面出现「余额已更新」。
- 开着读屏时：「我的账户」被标成标题；余额那一行停一次，两段文字一起念；停在 ↻ 上时念「刷新余额，按钮」，不念那个符号；点了刷新之后，读屏自己念出「余额已更新」。

单独试下面某一节时，先在 `activitycreate` 里建好页面和图标视图，再把那一节的代码接在后面：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  const icon = new TextView(activity);
  icon.text = '↻';
  page.addView(icon);
  activity.setContentView(page);
  // 接上下面的代码
});
```

## 给只有图标的按钮起名字

```js
icon.contentDescription = '刷新余额';
icon.addEventListener('click', () => {
  console.log('刷新');
});
```

**效果**：读屏停在 `icon` 上时，念「刷新余额」。

- [`contentDescription`](../api/view.md#实例属性) 是读屏念的**名字**：这个视图是什么。
- 有名字的视图一定是停留点，哪怕它不能点、也没有文字；名字清掉（写 `null` 或 `''`）之后，又由系统决定停不停。
- 视图自由时就能写，放进页面时交给系统。

## 说明它是什么

用视图拼的按钮、开关，读屏只念名字，不知道它是按钮还是开关。写 [`accessibilityRole`](../api/view.md#实例属性) 告诉它；能勾选的，再用 [`accessibilityChecked`](../api/view.md#实例属性) 说勾没勾上：

```js
const toggle = new TextView(activity);
toggle.text = '消息通知';
toggle.accessibilityRole = 'switch';
toggle.accessibilityChecked = false;
toggle.addEventListener('click', () => {
  toggle.accessibilityChecked = !toggle.accessibilityChecked;
});
```

**效果**：读屏停在 `toggle` 上时念「关闭」「消息通知」「开关」；点两下之后念「开启」。

- 类型的名字照网页 WAI-ARIA 的 `role`：`'button'`、`'checkbox'`、`'radio'`、`'switch'`、`'img'` 等，全部见 `accessibilityRole`。
- 表里没有的类型（标签页、链接、卡片），用 [`accessibilityRoleDescription`](../api/view.md#实例属性) 写读屏念的词：`tab.accessibilityRoleDescription = '标签页'`，读屏念「标签页」，不念类型自己的说法。
- 它们只改读屏怎么念，不改样子和行为：开关的样子、点了之后做什么，还是 App 自己做。
- 列表的格子上，在 [`bindview`](../api/recycler-view.md#事件) 里写。读屏开着时，已经显示的格子在 `bindview` 和 `createview` 以外第一次写，要等这个格子滚出去、再被拿来填别的项时才生效。

## 念出会变的状态

勾选以外的状态，读屏不知道，要写在 [`stateDescription`](../api/view.md#实例属性) 里：

```js
const download = new TextView(activity);
download.text = '离线地图';
download.stateDescription = '未下载';
download.addEventListener('click', () => {
  download.stateDescription = '下载中';
});
```

**效果**：读屏停在 `download` 上时先念「未下载」，再念「离线地图」；点一下之后念的状态变成「下载中」。

状态变了要自己写新的值。列表里「第 1 项，共 3 项」这类位置，用下面[列表和表格](#列表和表格)那一节的写法，读屏自己念。

## 选中的那一项

一排标签、一组分段按钮里现在选的那一个，写 [`isSelected`](../api/view.md#实例属性)：

```js
const tabs = new LinearLayout(activity);
tabs.orientation = 'horizontal';
tabs.accessibilityRole = 'tablist';
/** @type {TextView[]} */
const items = [];
for (const name of ['账单', '统计']) {
  const tab = new TextView(activity);
  tab.text = name;
  tab.accessibilityRoleDescription = '标签页';
  tab.isSelected = name === '账单';
  tab.addEventListener('click', () => {
    for (const other of items) other.isSelected = other === tab;
  });
  items.push(tab);
  tabs.addView(tab);
}
```

**效果**：读屏停在「账单」上时念它是选中的标签页；点「统计」之后，选中的换成「统计」。

- 写父视图时，里面的视图跟着变，和 Android 一样：标签由图标和文字两个视图拼成时，写外层就行。
- 只改状态，不改样子：选中的标签画成什么样由 App 自己画。

## 展开和收起

折叠的说明、下拉的菜单，写 [`accessibilityExpanded`](../api/view.md#实例属性) 说现在是展开还是收起，再在 [`accessibilityActions`](../api/view.md#实例属性) 里给 `'expand'` 或 `'collapse'`：

```js
const more = new LinearLayout(activity);
const detail = new TextView(activity);
detail.text = '手续费按金额的 0.1% 收取。';
detail.visibility = 'gone';
more.addView(detail);
if ('accessibilityExpanded' in more) more.accessibilityExpanded = false;
more.accessibilityActions = [{ action: 'expand' }];
more.addEventListener('accessibilityaction', (ev) => {
  if (ev.action !== 'expand' && ev.action !== 'collapse') return;
  const open = ev.action === 'expand';
  detail.visibility = open ? 'visible' : 'gone';
  if ('accessibilityExpanded' in more) more.accessibilityExpanded = open;
  more.accessibilityActions = [{ action: open ? 'collapse' : 'expand' }];
  ev.preventDefault();
});
```

**效果**：读屏念这一块「已收起」；用户选「展开」，说明出现，读屏念「已展开」。

`accessibilityExpanded` 是 Android 16 起才有的，所以先判断 `'accessibilityExpanded' in more`；更老的系统上读屏不念展开状态，操作照样能用。

## 滑块和进度条

用视图拼的滑块、进度条，写 [`accessibilityRangeInfo`](../api/view.md#实例属性) 告诉读屏值和上下限，读屏的用户调值时在 `accessibilityaction` 里改它：

```js
const brightness = new View(activity);
brightness.layoutParams = new LayoutParams(200, 40);
brightness.contentDescription = '亮度';
brightness.accessibilityRole = 'slider';
brightness.accessibilityRangeInfo = { type: 'percent', min: 0, max: 100, current: 40 };
brightness.accessibilityActions = [{ action: 'setProgress' }];
brightness.addEventListener('accessibilityaction', (ev) => {
  const range = brightness.accessibilityRangeInfo;
  if (range === null || range.type === 'indeterminate') return;
  let next = range.current;
  if (ev.action === 'scrollForward') next += 10;
  else if (ev.action === 'scrollBackward') next -= 10;
  else if (ev.action === 'setProgress' && ev.arguments !== null && typeof ev.arguments.value === 'number') {
    next = ev.arguments.value;
  } else return;
  brightness.accessibilityRangeInfo = { ...range, current: Math.min(100, Math.max(0, next)) };
  ev.preventDefault();
});
```

**效果**：读屏念「亮度」「滑块」和现在的百分比；用户上下滑，值加减 10；直接给一个值时调到那个值。

- 直接给一个值的操作是 `'setProgress'`，值在事件的 [`arguments`](../api/accessibility-action-event/arguments.md) 里。要写进 `accessibilityActions`，读屏才知道能这样调。
- 在页面上改了值，运行时等 200 毫秒告诉读屏一次，和系统的进度条一样。
- 不知道进度、一直在转的进度条，写 `{ type: 'indeterminate' }`（Android 16 起）。

## 列表和表格

不是 [`RecyclerView`](../api/recycler-view.md) 的列表，读屏不知道它是列表。在容器上写 [`accessibilityCollectionInfo`](../api/view.md#实例属性)，每一项写 [`accessibilityCollectionItemInfo`](../api/view.md#实例属性)：

```js
const steps = new LinearLayout(activity);
steps.orientation = 'vertical';
steps.accessibilityCollectionInfo = { rowCount: 3, columnCount: 1 };
['填写信息', '核对', '完成'].forEach((name, i) => {
  const step = new TextView(activity);
  step.text = name;
  step.accessibilityCollectionItemInfo = { rowIndex: i };
  steps.addView(step);
});
```

**效果**：读屏进入这一块时念它是一个 3 项的列表，停在「核对」上时念第 2 项。

`RecyclerView` 自己会告诉读屏行数和每个格子的位置，不用写；要改的话（比如不把标题行算进去），在列表上写 `accessibilityCollectionInfo`、在 [`bindview`](../api/recycler-view.md#事件) 里写格子的 `accessibilityCollectionItemInfo`。

## 标出标题

```js
const section = new TextView(activity);
section.text = '最近交易';
section.isAccessibilityHeading = true;
```

**效果**：`section` 被标成标题。用读屏的用户可以从一个标题直接跳到下一个标题，快速找到页面上的各个部分。

## 把一行当成一样东西

列表的一行、一张卡片常常由几个 `TextView` 拼成。默认读屏一个一个地停；在外层写 [`isScreenReaderFocusable`](../api/view.md#实例属性)，就停一次、一起念：

```js
const tradeRow = new LinearLayout(activity);
tradeRow.orientation = 'horizontal';
tradeRow.isScreenReaderFocusable = true;
const what = new TextView(activity);
what.text = '超市购物';
const howMuch = new TextView(activity);
howMuch.text = '-¥ 86.50';
tradeRow.addView(what);
tradeRow.addView(howMuch);
```

**效果**：读屏停在这一行上，一次念完「超市购物」和「-¥ 86.50」。

## 给读屏加操作

滑开一行露出「删除」、按住拖动排序，这些手势读屏的用户做不了：读屏开着时，手指在屏幕上滑是在视图之间移动。把这些事写进 [`accessibilityActions`](../api/view.md#实例属性)，读屏会把它们列在自己的操作菜单里：

```js
const trade = new TextView(activity);
trade.text = '超市购物 -¥ 86.50';
trade.accessibilityActions = [
  { custom: 'hide', label: '隐藏这笔交易' },
  { custom: 'report', label: '报告问题' },
];
trade.addEventListener('accessibilityaction', (ev) => {
  if (ev.custom === 'hide') trade.visibility = 'gone';
  if (ev.custom === 'report') console.log('报告问题');
});
```

**效果**：读屏停在这一行上时，用户打开读屏的操作菜单，看到「隐藏这笔交易」和「报告问题」；选了第一项，这一行消失。

- `custom` 是 App 自己起的名字，事件里靠它认出是哪一项；`label` 是读屏念的词。
- 读屏自带的操作（点击、长按、展开、收起……）用 `{ action, label }`：写上 `label` 换掉读屏念的词。视图本来不会做的，比如普通视图上的 `'expand'`，在 [`accessibilityaction`](../api/view.md#事件) 里自己做，再调 `preventDefault()`。
- 代码也能做一个操作：[`performAccessibilityAction('click')`](../api/view.md#实例方法) 和读屏的用户点两下一样，先派发 `accessibilityaction`。带参数的操作把参数写在第二个参数里：`performAccessibilityAction('setProgress', { value: 6 })`。
- 系统自己加的操作，读屏的用户用了反而不对的（一行能点、但点了没有意义），写 `{ action: 'click', remove: true }` 拿掉。只是读屏不再提供，手指照样能点。

## 跳过纯装饰的视图

只是装饰、不带信息的视图，写 [`importantForAccessibility`](../api/view.md#实例属性) 为 `'no'`，读屏就不在它上面停：

```js
const sparkle = new TextView(activity);
sparkle.text = '✦';
sparkle.importantForAccessibility = 'no';
```

**效果**：读屏跳过 `sparkle`。

- `TextView`（连同 `EditText`）和 `RecyclerView` 默认是 `'yes'`；别的视图默认是 `'auto'`，由系统按能不能点、有没有文字、有没有名字决定。
- `'no'` 只管这个视图自己，它里面的子视图照常。要连里面的一起跳过，用 `'noHideDescendants'`。

## 弹出浮层时

浮层（用视图拼的弹窗、底部面板）盖在页面上时，读屏还能摸到被盖住的内容。让读屏只在浮层里转：

```js
const content = new LinearLayout(activity);
const sheet = new LinearLayout(activity);
sheet.visibility = 'gone';
sheet.accessibilityPaneTitle = '选择支付方式';

const open = new TextView(activity);
open.text = '付款';
open.addEventListener('click', () => {
  content.importantForAccessibility = 'noHideDescendants';
  sheet.visibility = 'visible';
});

const close = new TextView(activity);
close.text = '取消';
close.addEventListener('click', () => {
  content.importantForAccessibility = 'auto';
  sheet.visibility = 'gone';
});

content.addView(open);
sheet.addView(close);
```

**效果**

- 点「付款」后，面板出现，读屏念面板的标题「选择支付方式」；读屏摸不到 `content` 里的任何视图，只在面板里转。
- 点「取消」后，面板消失，读屏念页面所在窗口的标题，`content` 又能被读屏摸到。

`'noHideDescendants'` 让 `content` 连同它里面的视图从读屏里消失，改回 `'auto'` 又出现。

- [`accessibilityPaneTitle`](../api/view.md#实例属性) 写在浮层最外面的那个视图上。设了标题的视图出现时，读屏念这个标题。
- `content` 默认是 `'auto'`，所以关掉时改回 `'auto'`。如果你给它写过别的值，改回那个值。

怎么用视图拼浮层，见[用视图拼弹窗和菜单](overlays.md)。

## 内容变了时让读屏念出来

表单的错误信息、加载状态这类会自己变的文字，用户的读屏不一定停在那里。写 [`accessibilityLiveRegion`](../api/view.md#实例属性)，内容一变读屏就自己念：

```js
const error = new TextView(activity);
error.setTextColor(0xffd32f2f | 0);
error.accessibilityLiveRegion = 'polite';
error.text = '手机号格式不对';
```

**效果**：`error` 的文字变了时，读屏念完手上正在念的，再念「手机号格式不对」。

- `'polite'`：等读屏念完再念。大多数提示用它。
- `'assertive'`：打断正在念的，马上念。只用在不马上知道就会出问题的地方，比如付款失败。
- `'none'`（默认）：不主动念。

## 说明输入框是填什么的

输入框前面的那行说明，写 [`labelFor`](../api/view.md#实例属性) 指向输入框：

```js
const phoneLabel = new TextView(activity);
phoneLabel.text = '手机号';
const phone = new EditText(activity);
phoneLabel.labelFor = phone;
page.addView(phoneLabel);
page.addView(phone);
```

**效果**：读屏停在输入框上时，念「手机号对应的编辑框」，用户就知道这个框要填什么。

`labelFor` 直接写视图，两个视图都在同一个页面上时才生效。

## 调整阅读顺序

读屏默认按视图在屏幕上的位置排顺序。两栏的排版这类按位置排不对的地方，用 [`accessibilityTraversalBefore`](../api/view.md#实例属性)、[`accessibilityTraversalAfter`](../api/view.md#实例属性) 改：

```js
const leftTitle = new TextView(activity);
leftTitle.text = '收入';
const leftValue = new TextView(activity);
leftValue.text = '¥ 8,000';
const rightTitle = new TextView(activity);
rightTitle.text = '支出';

leftTitle.accessibilityTraversalBefore = leftValue;
leftValue.accessibilityTraversalBefore = rightTitle;
```

**效果**：读屏先念「收入」，再念「¥ 8,000」，然后才是「支出」，不会在两栏之间来回跳。

`accessibilityTraversalBefore` 写在先念的视图上，值是后念的那个；`accessibilityTraversalAfter` 反过来。两个视图在同一个页面上时才生效。

## 长按时的提示

```js
icon.tooltipText = '刷新余额';
```

**效果**：用户长按 `icon` 时，旁边显示「刷新余额」。视图没有 `contentDescription` 时，读屏念这行字。

只有图标的按钮，名字还是写在 `contentDescription` 里；[`tooltipText`](../api/view.md#实例属性) 是给看得见屏幕的用户的补充。

## 挡住敏感的内容

手机上除了读屏，还可能开着别的无障碍服务（比如密码管理器），它们也能读到界面上的内容。从 Android 14 起，密码、银行卡号这类内容可以对它们隐藏：

```js
const cardNumber = new EditText(activity);
if ('accessibilityDataSensitive' in View.prototype) {
  cardNumber.accessibilityDataSensitive = 'yes';
}
```

**效果**：Android 14 起，`cardNumber` 的内容对读屏以外的无障碍服务隐藏；Android 11 到 13 上什么都不做。

Android 11 到 13 上视图没有 [`accessibilityDataSensitive`](../api/view.md#实例属性) 这个属性，用之前先判断。

## 知道读屏开没开

[`application.accessibilityManager`](../api/application.md#实例属性) 告诉你读屏开没开，开关时发事件：

```js
const manager = application.accessibilityManager;
function update() {
  console.log(manager.isTouchExplorationEnabled ? '读屏开着' : '读屏关着');
}
update();
manager.addEventListener('touchexplorationenabledchange', update);
```

**效果**：先输出现在的状态；用户打开或关掉读屏时，再输出一次。

- 判断读屏，看 [`isTouchExplorationEnabled`](../api/accessibility-manager/istouchexplorationenabled.md)。
- [`isEnabled`](../api/accessibility-manager/isenabled.md) 是「有没有任何一个无障碍服务开着」，密码管理器这类开着时也是 `true`，用户不一定在用读屏。

读屏开着时，停掉自动轮播这类会自己动的东西：用户在念到一半时内容就换了。

## 会自己消失的界面留久一点

几秒后自动收起的提示条，读屏用户可能还没念完、没来得及点就没了。用户可以在无障碍设置里调「操作等待时间」，要求这类界面多留一会儿。用 [`getRecommendedTimeoutMillis()`](../api/accessibility-manager/getrecommendedtimeoutmillis.md) 算出该留多久：

```js
const manager = application.accessibilityManager;
const toast = new TextView(activity);
toast.text = '已复制到剪贴板';
const ms = manager.getRecommendedTimeoutMillis(3000, ['text']);
setTimeout(() => {
  toast.visibility = 'gone';
}, ms);
```

**效果**：用户没调过「操作等待时间」时，`toast` 3 秒后消失；调过时留得更久。

第二个参数说界面里有什么：`'text'`（文字）、`'icons'`（图标）、`'controls'`（能点的控件）。系统给有控件和没有控件的界面各存一个时长：在 Pixel 6（Android 17）上，两个分别设成 30000 毫秒、60000 毫秒，传 5000 时，`['controls']` 得到 30000，`['text']` 得到 60000。

## 打断读屏

```js
const manager = application.accessibilityManager;
manager.interrupt();
```

**效果**：读屏停下正在念的内容。没开任何无障碍服务时什么都不做。

要让读屏念出一段新内容，用前面的[`accessibilityLiveRegion`](#内容变了时让读屏念出来)。

## 参见

- [`View`](../api/view.md)：读屏相关的属性都在视图上
- [`AccessibilityManager`](../api/accessibility-manager.md)：读屏开没开、界面该留多久
- [用视图拼弹窗和菜单](overlays.md)：浮层怎么拼
- [做一个输入框](text-input.md)：输入框
