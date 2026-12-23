---
type: reference
native: UIPasteboard
status: partial
---

# `UIPasteboard`

**`UIPasteboard`** 表示一个剪贴板：App 把文字、网址、图片、颜色或者任意格式的数据放进去，之后再从里面取出来。

剪贴板分两种：

- **系统剪贴板**，所有 App 共用。App 写进去的东西，用户能在任何 App 里粘贴；用户在别的 App 里复制的东西，App 也能读出来。它从 [`UIPasteboard.generalPasteboard`](ui-pasteboard/generalpasteboard.md) 取。
- **App 自己的剪贴板**，有名字，只有这个 App（和同一个开发者团队的 App）看得到，不会碰到用户在系统剪贴板里的内容。用 [`UIPasteboard.pasteboardWithUniqueName()`](ui-pasteboard/pasteboardwithuniquename.md) 或 [`UIPasteboard.pasteboardWithName()`](ui-pasteboard/pasteboardwithname.md) 取，用 [`UIPasteboard.removePasteboardWithName()`](ui-pasteboard/removepasteboardwithname.md) 删掉。

读和写都是同步的：赋值的那一行执行完，内容已经在剪贴板里；读的那一行返回时，拿到的就是内容。只有识别内容（[`detectPatternsForPatterns()`](ui-pasteboard/detectpatternsforpatterns.md)、[`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)）返回 Promise。

**继承关系**：`EventTarget` → `NSObject` → `UIPasteboard`

复制、粘贴按钮怎么写才不惊扰用户，见指南[复制和粘贴](../guides/clipboard.md)。

## 构造函数

不能用 `new` 创建。`new UIPasteboard()` 抛 `TypeError: Illegal constructor: UIPasteboard is created by the runtime, not by new`。实例从下面的静态属性和静态方法取。

## 静态属性

[`UIPasteboard.generalPasteboard`](ui-pasteboard/generalpasteboard.md) <small>只读</small>

整个系统共用的剪贴板。每次读得到同一个对象。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| [`UIPasteboard.pasteboardWithName()`](ui-pasteboard/pasteboardwithname.md) | 按名字取 App 自己的剪贴板，可以顺便建出来 |
| [`UIPasteboard.pasteboardWithUniqueName()`](ui-pasteboard/pasteboardwithuniquename.md) | 建一个名字不会重复的 App 自己的剪贴板 |
| [`UIPasteboard.removePasteboardWithName()`](ui-pasteboard/removepasteboardwithname.md) | 删掉 App 自己的一个剪贴板 |

## 实例属性

还继承 `NSObject` 的属性。

关于剪贴板本身：

| 属性 | 说明 |
| --- | --- |
| [`name`](ui-pasteboard/name.md) <small>只读</small> | 剪贴板的名字 |
| [`isPersistent`](ui-pasteboard/ispersistent.md) <small>只读</small> | App 退出之后内容还在不在 |
| [`changeCount`](ui-pasteboard/changecount.md) <small>只读</small> | 内容变化的计数 |
| [`numberOfItems`](ui-pasteboard/numberofitems.md) <small>只读</small> | 剪贴板里有几条内容 |
| [`pasteboardTypes`](ui-pasteboard/pasteboardtypes.md) <small>只读</small> | 第一条内容有哪几种表示 |

按内容的种类读写。读这些属性会取出内容，可能弹出[系统提示](#读取时的系统提示)；`has…` 几个只查询：

| 属性 | 说明 |
| --- | --- |
| [`string`](ui-pasteboard/string.md) | 第一条文字 |
| [`strings`](ui-pasteboard/strings.md) | 全部的文字，一条一个 |
| [`hasStrings`](ui-pasteboard/hasstrings.md) <small>只读</small> | 有没有文字 |
| [`URL`](ui-pasteboard/url.md) | 第一个网址 |
| [`URLs`](ui-pasteboard/urls.md) | 全部的网址 |
| [`hasURLs`](ui-pasteboard/hasurls.md) <small>只读</small> | 有没有网址 |
| [`image`](ui-pasteboard/image.md) | 第一张图片 |
| [`images`](ui-pasteboard/images.md) | 全部的图片 |
| [`hasImages`](ui-pasteboard/hasimages.md) <small>只读</small> | 有没有图片 |
| [`color`](ui-pasteboard/color.md) | 第一个颜色 |
| [`colors`](ui-pasteboard/colors.md) | 全部的颜色 |
| [`hasColors`](ui-pasteboard/hascolors.md) <small>只读</small> | 有没有颜色 |
| [`items`](ui-pasteboard/items.md) | 全部的内容，每条带上它的每一种表示 |

## 实例方法

写内容：

| 方法 | 说明 |
| --- | --- |
| [`setItems()`](ui-pasteboard/setitems.md) | 替换全部的内容，可以设过期时间、只留在这台设备上 |
| [`addItems()`](ui-pasteboard/additems.md) | 在后面加几条内容 |
| [`setValue()`](ui-pasteboard/setvalue.md) | 用一种类型放一个值，替换全部的内容 |
| [`setData()`](ui-pasteboard/setdata.md) | 用一种类型放一段二进制数据，替换全部的内容 |

按类型读内容：

| 方法 | 说明 |
| --- | --- |
| [`valueForPasteboardType()`](ui-pasteboard/valueforpasteboardtype.md) | 第一条内容里某种类型的值 |
| [`valuesForPasteboardType()`](ui-pasteboard/valuesforpasteboardtype.md) | 几条内容里某种类型的值 |
| [`dataForPasteboardType()`](ui-pasteboard/dataforpasteboardtype.md) | 某种类型的原始字节 |

只查询，不取内容：

| 方法 | 说明 |
| --- | --- |
| [`containsPasteboardTypes()`](ui-pasteboard/containspasteboardtypes.md) | 有没有某几种类型 |
| [`pasteboardTypesForItemSet()`](ui-pasteboard/pasteboardtypesforitemset.md) | 每条内容有哪几种类型 |
| [`itemSetWithPasteboardTypes()`](ui-pasteboard/itemsetwithpasteboardtypes.md) | 哪几条内容带着某几种类型 |
| [`detectPatternsForPatterns()`](ui-pasteboard/detectpatternsforpatterns.md) | 内容像不像网址、数字、电话号码这些，不弹提示 |

识别并取出值：

| 方法 | 说明 |
| --- | --- |
| [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) | 认出内容里的网址、数字、电话号码这些，并取出它们 |

## 事件

用 `addEventListener()` 监听。

| 事件 | 什么时候派发 |
| --- | --- |
| [`change`](ui-pasteboard/change-event.md) | 这个 App 自己修改了这个剪贴板的内容。别的 App 修改时不派发 |

## 条目和类型

剪贴板里的内容是一列**条目**（item）。一条是用户复制的一样东西。[`numberOfItems`](ui-pasteboard/numberofitems.md) 是条目的个数，下标从 0 开始。

一条可以同时有几种**表示**。比如复制一段带格式的文字，同一条里既有纯文本，也有 HTML，粘贴的一方挑自己认得的那种。每种表示用一个**类型标识符**（Uniform Type Identifier）区分：它是 iOS 用来说明一段数据是什么格式的字符串，比如：

| 类型标识符 | 是什么 |
| --- | --- |
| `'public.utf8-plain-text'` | 纯文本 |
| `'public.html'` | HTML |
| `'public.url'` | 网址 |
| `'public.png'`、`'public.jpeg'` | 图片 |
| `'com.example.order'` | 自己定的格式。用反过来写的域名开头，免得和别人的重名 |

[`items`](ui-pasteboard/items.md) 里一条是一个对象，键是类型标识符，值是这种表示的内容：

```js
[
  { 'public.utf8-plain-text': 'hello', 'public.html': '<b>hello</b>' },
  { 'public.url': new URL('https://example.com/') },
]
```

写的时候键可以写 `'automatic'`：系统按值自己决定放哪几种表示，比如一张图片会放成 PNG、JPEG 等几种。读回来时没有 `'automatic'` 这个键，只有系统放的那几种。

## 值怎么对应

一种表示的值，在 JS 里是下面这些：

| 剪贴板里的值 | JS |
| --- | --- |
| 文字 | 字符串 |
| 数 | 有限的数（不能是 `NaN`、`Infinity`） |
| 布尔 | 布尔 |
| 日期 | `Date` |
| 二进制数据 | `Blob` |
| 数组、字典 | 数组、普通对象，里面只能是上面这几种 |
| 网址 | [`URL`](url.md) 对象 |
| 图片 | [`UIImage`](ui-image.md) |
| 颜色 | [`UIColor`](ui-color.md) |
| 带格式的文字 | [`NSAttributedString`](ns-attributed-string.md) |

后四种只能做一种表示的整个值，不能放在数组或字典里面。数组和字典里放了它们，或者放了 `null`、函数、`Map` 这类别的值，写入抛 `DataCloneError`，报错里写出是哪个位置，比如 `items[1]["com.example.x"].a[1]: function cannot be put on the pasteboard; …`。

读出来的值也是这几种。别的 App 放了 JS 里没有对应的值时，这个值被略去，控制台打一条警告。

## 读取时的系统提示

读剪贴板里的内容时，如果内容是用户在**别的 App** 里复制的，系统会先弹出一个提示，让用户决定是否允许这个 App 粘贴。**用户回应之前，读内容的那一行不返回。** 这段时间里 App 的代码不执行：定时器不触发，事件回调不执行，界面不响应。

在真机（iPhone 14）上实测过一次：读别的 App 复制的文字，这一行用了 6613 毫秒才返回。这个时长就是用户看到提示到点下按钮的时间，它取决于用户，没有上限。

| 成员 | 会不会有提示 |
| --- | --- |
| 读 [`string`](ui-pasteboard/string.md)、[`strings`](ui-pasteboard/strings.md)、[`URL`](ui-pasteboard/url.md)、[`URLs`](ui-pasteboard/urls.md)、[`image`](ui-pasteboard/image.md)、[`images`](ui-pasteboard/images.md)、[`color`](ui-pasteboard/color.md)、[`colors`](ui-pasteboard/colors.md)、[`items`](ui-pasteboard/items.md) | 内容来自别的 App 时会 |
| [`valueForPasteboardType()`](ui-pasteboard/valueforpasteboardtype.md)、[`valuesForPasteboardType()`](ui-pasteboard/valuesforpasteboardtype.md)、[`dataForPasteboardType()`](ui-pasteboard/dataforpasteboardtype.md)、[`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) | 内容来自别的 App 时会 |
| `has…` 四个属性、[`numberOfItems`](ui-pasteboard/numberofitems.md)、[`pasteboardTypes`](ui-pasteboard/pasteboardtypes.md)、[`changeCount`](ui-pasteboard/changecount.md) | 不会 |
| [`containsPasteboardTypes()`](ui-pasteboard/containspasteboardtypes.md)、[`pasteboardTypesForItemSet()`](ui-pasteboard/pasteboardtypesforitemset.md)、[`itemSetWithPasteboardTypes()`](ui-pasteboard/itemsetwithpasteboardtypes.md)、[`detectPatternsForPatterns()`](ui-pasteboard/detectpatternsforpatterns.md) | 不会 |
| 内容是这个 App 自己写进去的，读什么都 | 不会 |
| 写 | 不会 |

只有读 `string` 弹出提示在真机上实测过；其余几个取内容的成员会弹出提示，来自 iOS 的规则，**未在真机验证**。用户在提示里选了不允许时读到什么，**未在模拟器验证**。

所以只在用户明确要粘贴时读内容，见指南里的[推荐的做法](../guides/clipboard.md#推荐的做法)。只想知道「有没有」「是不是网址」，用不取内容的那几个成员。

## 示例

下面的代码从空白 App 开始，在屏幕上放一个按钮。点它，把一个订单号放进系统剪贴板：纯文本和一个网址放在同一条里。

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const pasteboard = UIPasteboard.generalPasteboard;

  const button = UIButton.buttonWithType('system');
  button.setTitle('复制订单号', { forState: ['normal'] });
  button.frame = new CGRect(40, 120, 200, 44);
  page.view.addSubview(button);

  button.addEventListener('click', () => {
    pasteboard.items = [{
      'public.utf8-plain-text': '20261112-0042',
      'public.url': new URL('https://example.com/orders/20261112-0042'),
    }];
    console.log('已复制');
  });
});
```

**效果**

- 屏幕左上方出现一个文字按钮「复制订单号」。
- 点它，控制台输出 `已复制`。
- 切到备忘录粘贴，出现 `20261112-0042`；切到浏览器的地址栏粘贴，出现那个网址。

这段代码没有作为一个整体在模拟器运行过。「写进去再读出来是同样的内容」在验收用例里核对过；切到别的 App 粘贴这一步**未在模拟器验证**。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `UIPasteboard.generalPasteboard` | `UIPasteboard.generalPasteboard` |
| `[UIPasteboard pasteboardWithName:name create:YES]` | `UIPasteboard.pasteboardWithName(name, { create: true })` |
| `pasteboard.string = @"文字"` | `pasteboard.string = '文字'` |
| `pasteboard.URL = [NSURL URLWithString:…]` | `pasteboard.URL = 'https://…'`，读出来是字符串 |
| `pasteboard.color = UIColor.redColor` | `pasteboard.color = UIColor.redColor` |
| `pasteboard.items = @[@{…}]` | `pasteboard.items = [{ … }]` |
| `[pasteboard setItems:items options:@{UIPasteboardOptionLocalOnly: @YES}]` | `pasteboard.setItems(items, { localOnly: true })` |
| `NSIndexSet` | 下标的数组，比如 `[0, 2]` |
| `NSData` | `Blob` |
| `[pasteboard detectPatternsForPatterns:… completionHandler:…]` | `await pasteboard.detectPatternsForPatterns([…])` |
| 监听 `UIPasteboardChangedNotification` | `pasteboard.addEventListener('change', …)` |

`itemProviders`、`setItemProviders:localOnly:expirationDate:`、`setObjects:` 用 `NSItemProvider` 放内容，这里没有；同样的内容用 [`items`](ui-pasteboard/items.md) 和 [`setItems()`](ui-pasteboard/setitems.md) 放。`setPersistent:` 从 iOS 10 起不起作用，这里没有。

与浏览器的对照：

| 浏览器 | Nacre |
| --- | --- |
| `await navigator.clipboard.writeText('文字')` | `pasteboard.string = '文字'`，同步 |
| `await navigator.clipboard.readText()` | `pasteboard.string`，同步，可能停住界面等用户回应 |
| `await navigator.clipboard.write([new ClipboardItem({…})])` | `pasteboard.items = [{ … }]`，同步 |
| `await navigator.clipboard.read()` | `pasteboard.items`，同步 |
| 没有对应 | `has…`、`changeCount`、`detectPatternsForPatterns()` |

## 参见

- [复制和粘贴](../guides/clipboard.md)：粘贴按钮、复制图片、几种表示、App 自己的剪贴板、识别网址
- [`UIPasteboardChangeEvent`](ui-pasteboard-change-event.md)：`change` 事件的事件对象
- [`DDMatch`](dd-match.md)：[`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) 认出来的电话号码、地址这些
- [`UIButton`](ui-button.md)：例子里触发复制的按钮
- [`application`](application.md)：`active` 事件，App 回到前台时检查 `changeCount`
- [运行时怎么工作](how-it-works.md)：为什么一行代码不返回时整个界面不动
