# 复制和粘贴

这一篇讲怎么用 [`UIPasteboard`](../api/ui-pasteboard.md) 做「复制」和「粘贴」：把文字、图片放进系统剪贴板，读出用户复制的内容，一样东西同时放几种表示，放一段会过期的内容，只在 App 里面传递内容，以及怎样读才不惊扰用户。每个成员的细节在 [`UIPasteboard`](../api/ui-pasteboard.md) 的参考页。

## 推荐的做法

- **只在用户做了「复制」时写剪贴板。** 剪贴板是用户的，里面可能有他刚复制的内容。不要在启动时或后台自动写。
- **只在用户明确要粘贴时读内容。** 比如用户点了 App 里的「粘贴」按钮。[`string`](../api/ui-pasteboard/string.md)、[`URL`](../api/ui-pasteboard/url.md)、[`image`](../api/ui-pasteboard/image.md)、[`items`](../api/ui-pasteboard/items.md) 这些取内容的成员，在内容来自别的 App 时会弹出系统提示，并且用户回应之前界面不动（见[读取时的系统提示](../api/ui-pasteboard.md#读取时的系统提示)）。用户点了按钮，这个提示是他预期之内的，界面停住的那几秒他正在看提示。
- **不要在启动时、回到前台时或定时器里读内容。** 那样用户一打开 App 就看到「是否允许粘贴」的提示，而且在他回应之前整个界面不动。
- **想知道「有没有可粘贴的东西」，读 [`hasStrings`](../api/ui-pasteboard/hasstrings.md)、[`hasURLs`](../api/ui-pasteboard/hasurls.md)、[`hasImages`](../api/ui-pasteboard/hasimages.md)。** 它们只查询，不取内容，不会有提示。用它们决定「粘贴」按钮是否可点。
- **想知道「是不是网址」「是不是数字」，用 [`detectPatternsForPatterns()`](../api/ui-pasteboard/detectpatternsforpatterns.md)。** 它也不取内容，见[打开剪贴板里的链接](#打开剪贴板里的链接)。
- **想知道「内容变了没有」，比较 [`changeCount`](../api/ui-pasteboard/changecount.md)。** 它同样不取内容。
- **只在 App 里面传递的内容，放进 App 自己的剪贴板。** 不占用户的系统剪贴板，读的时候也不会有提示，见[只在 App 里面复制粘贴](#只在-app-里面复制粘贴)。

## 第一个例子

从空白 App 开始，放一个「复制」按钮和一个「粘贴」按钮。

```js
/** @type {UIPasteboard} */
const pasteboard = UIPasteboard.generalPasteboard;

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const copy = UIButton.buttonWithType('system');
  copy.setTitle('复制订单号', { forState: ['normal'] });
  copy.frame = new CGRect(40, 120, 200, 44);
  page.view.addSubview(copy);
  copy.addEventListener('click', () => {
    pasteboard.string = '20261112-0042';
    console.log('已复制');
  });

  const paste = UIButton.buttonWithType('system');
  paste.setTitle('粘贴', { forState: ['normal'] });
  paste.frame = new CGRect(40, 180, 200, 44);
  page.view.addSubview(paste);
  paste.addEventListener('click', () => {
    if (!pasteboard.hasStrings) {
      console.log('剪贴板里没有文字');
      return;
    }
    const text = pasteboard.string; // 可能弹出系统提示，等用户回应后才返回
    if (text !== null) {
      console.log('粘贴：' + text);
    }
  });
});
```

**效果**

- 屏幕左上方出现两个文字按钮「复制订单号」和「粘贴」。
- 点「复制订单号」，控制台输出 `已复制`。切到别的 App 粘贴，出现 `20261112-0042`。**切到别的 App 粘贴未在模拟器验证。**
- 剪贴板里没有文字时点「粘贴」，输出 `剪贴板里没有文字`，不读内容，不会有提示。
- 有文字时点「粘贴」，读出来并输出；内容来自别的 App 时，系统先弹出提示。

读 `hasStrings` 之后仍然要判断 `string` 是不是 `null`：两次读之间内容可能变了。

这段代码没有作为一个整体在模拟器运行过。「写进去再读出来是同一段文字」在验收用例里核对过。

下面各节沿用这里的 `pasteboard`。

## 清空剪贴板

```js
pasteboard.string = null;
console.log(pasteboard.string, pasteboard.hasStrings);
```

**结果**：剪贴板被清空，控制台输出 `null false`。

清空的是整个系统剪贴板，包括用户在别的 App 里复制的内容。

## 复制图片

```js
/** @param {UIImage} image */
function copyImage(image) {
  pasteboard.image = image;
}

/** @param {UIImageView} imageView */
function pasteImage(imageView) {
  if (!pasteboard.hasImages) {
    console.log('剪贴板里没有图片');
    return;
  }
  const image = pasteboard.image; // 可能弹出系统提示
  if (image !== null) {
    imageView.image = image;
  }
}
```

**效果**

- `copyImage()` 之后，剪贴板里是这张图片，原来的内容没了。在别的 App 里粘贴得到这张图片。**在别的 App 里粘贴未在模拟器验证。**
- `pasteImage()` 把剪贴板里的第一张图片放进图片视图。读出来的是一张新的 `UIImage`，像素尺寸和放进去的一样。
- 剪贴板里有几张图片时，[`images`](../api/ui-pasteboard/images.md) 读出全部。

## 一样东西放几种表示

一条内容可以同时放几种表示，每种用一个类型标识符标明格式。粘贴的一方挑自己认得的那种：备忘录拿文字，浏览器拿网址，自己的 App 拿完整的数据。

```js
pasteboard.items = [
  {
    'public.utf8-plain-text': '订单 20261112-0042',
    'public.url': new URL('https://example.com/orders/20261112-0042'),
    'com.example.shop.order': { id: '20261112-0042', total: 128, paid: true },
  },
];

const order = pasteboard.valueForPasteboardType('com.example.shop.order');
console.log(pasteboard.numberOfItems, pasteboard.string, order);
```

**效果**

- 剪贴板里有 1 条内容，带 3 种表示。控制台输出 `1 订单 20261112-0042 {id: "20261112-0042", total: 128, paid: true}`。
- 读自己刚放进去的内容不会弹出系统提示。
- 在备忘录里粘贴得到文字 `订单 20261112-0042`。**在别的 App 里粘贴未在模拟器验证。**

自己定义的类型用反写的域名起名，比如 `com.example.shop.order`，免得和别人的撞上。值能放什么，见[值怎么对应](../api/ui-pasteboard.md#值怎么对应)。只想知道某条有哪几种表示、不取内容，用 [`pasteboardTypesForItemSet()`](../api/ui-pasteboard/pasteboardtypesforitemset.md)。

## 放一段会过期的内容

验证码、一次性的链接这类内容，过一会儿就不该留在剪贴板里。用 [`setItems()`](../api/ui-pasteboard/setitems.md) 写，带上过期的时刻：

```js
/** @param {string} code */
function copyCode(code) {
  pasteboard.setItems([{ 'public.utf8-plain-text': code }], {
    expirationDate: new Date(Date.now() + 60_000),
    localOnly: true,
  });
}
```

**效果**

- 验证码放进系统剪贴板，60 秒后被系统清掉：之后 [`numberOfItems`](../api/ui-pasteboard/numberofitems.md) 是 0，`string` 是 `null`。
- `localOnly: true`：不经「通用剪贴板」同步到用户的其他设备。**跨设备同步未在模拟器验证。**

## 只在 App 里面复制粘贴

App 里面把一样东西从一处挪到另一处（比如复制一张卡片，到另一个页面粘贴），不必经过系统剪贴板。用 App 自己的剪贴板：不会盖掉用户在系统剪贴板里的内容，读的时候也不会有系统提示。

```js
const cards = UIPasteboard.pasteboardWithName('com.example.shop.cards', { create: true });
if (cards !== null) {
  cards.items = [{ 'com.example.shop.card': { id: 7, title: '周末清单' } }];
  console.log(cards.valueForPasteboardType('com.example.shop.card'));
}
```

**效果**：输出 `{id: 7, title: "周末清单"}`。系统剪贴板的内容不变。

- 按同一个名字再取一次，得到的是同一个剪贴板，所以 App 的两个页面各自用这个名字取，拿到的是同一份内容。
- 不再需要时用 [`removePasteboardWithName()`](../api/ui-pasteboard/removepasteboardwithname.md) 删掉。
- 只在这一次运行里用的，[`pasteboardWithUniqueName()`](../api/ui-pasteboard/pasteboardwithuniquename.md) 取一个名字不会撞的新剪贴板。

## 打开剪贴板里的链接

用户复制了一个网址，回到 App 时显示一个「打开复制的链接」按钮，点了才去读。判断是不是网址用 [`detectPatternsForPatterns()`](../api/ui-pasteboard/detectpatternsforpatterns.md)：它不取内容，所以不会弹出系统提示。

```js
/** @param {UIViewController} page */
function addOpenLinkButton(page) {
  const open = UIButton.buttonWithType('system');
  open.setTitle('打开复制的链接', { forState: ['normal'] });
  open.frame = new CGRect(40, 240, 240, 44);
  open.isHidden = true;
  page.view.addSubview(open);

  application.addEventListener('active', () => {
    pasteboard.detectPatternsForPatterns(['probableWebURL']).then((found) => {
      open.isHidden = !found.includes('probableWebURL');
    });
  });

  open.addEventListener('click', () => {
    pasteboard.detectValuesForPatterns(['probableWebURL']).then((values) => {
      const url = values.probableWebURL; // 可能弹出系统提示
      if (url !== undefined) {
        application.openURL(url);
      }
    });
  });
}
```

**效果**

- App 回到前台时，剪贴板里的文字像一个网址，按钮出现；不像，按钮藏起来。这一步没有系统提示。
- 点按钮，内容来自别的 App 时系统先弹出提示；用户允许之后，用浏览器打开这个网址。
- 这段代码没有作为一个整体在模拟器运行过。「像网址时认得出来、认出来的值是什么」在验收用例里核对过。

同样的办法能认出电话号码、邮箱地址、日期、金额这些，认出来的值见 [`detectValuesForPatterns()`](../api/ui-pasteboard/detectvaluesforpatterns.md)。

## 用户离开 App 期间内容变了没有

别的 App 修改剪贴板时，这个 App 收不到任何事件。要知道用户离开期间内容有没有变，在回到前台时比较 `changeCount`：

```js
let seen = pasteboard.changeCount;

application.addEventListener('active', () => {
  if (pasteboard.changeCount !== seen) {
    seen = pasteboard.changeCount;
    console.log('剪贴板的内容变了');
  }
});
```

**结果**：用户切到别的 App 复制了东西再切回来，输出 `剪贴板的内容变了`。

这段代码只读 `changeCount`，不会有系统提示。发现变了之后不要接着读 `string`，否则用户一回到 App 就看到提示。适合的做法是让「粘贴」按钮变成可点，等用户自己点。

## 自己的代码改了剪贴板时得到通知

App 自己写了剪贴板之后，剪贴板上派发 [`change`](../api/ui-pasteboard/change-event.md) 事件，事件上带着这次加进来、去掉的类型：

```js
pasteboard.addEventListener('change', (e) => {
  console.log('变了，现在的计数是 ' + pasteboard.changeCount + '，加进来 ' + e.typesAdded.length + ' 种');
});

pasteboard.string = '新的内容';
```

**结果**：输出两行 `变了，现在的计数是 …`，两行里的计数相同。真机上一次写入派发两次事件，所以回调里的操作要能重复执行。

## 参见

- [`UIPasteboard`](../api/ui-pasteboard.md)
- [`DDMatch`](../api/dd-match.md)：认出来的电话号码、地址这些
- [`UIButton`](../api/ui-button.md)：例子里的按钮
- [`UIImageView`](../api/ui-image-view.md)：显示粘贴进来的图片
- [`application`](../api/application.md)：`active` 事件和 `openURL()`
