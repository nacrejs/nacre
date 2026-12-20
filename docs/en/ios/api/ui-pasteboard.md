---
type: reference
native: UIPasteboard
status: partial
---

# `UIPasteboard`

**`UIPasteboard`** represents a clipboard: the app puts text, URLs, images, colors, or data in any format into it, and later takes them out again.

There are two kinds of clipboard:

- **The system clipboard**, shared by all apps. What the app writes into it, the user can paste in any app; what the user copied in another app, the app can read from it. Get it from [`UIPasteboard.generalPasteboard`](ui-pasteboard/generalpasteboard.md).
- **The app's own clipboards**, which have names and are visible only to this app (and to apps from the same developer team); they never touch what the user has on the system clipboard. Get one with [`UIPasteboard.pasteboardWithUniqueName()`](ui-pasteboard/pasteboardwithuniquename.md) or [`UIPasteboard.pasteboardWithName()`](ui-pasteboard/pasteboardwithname.md), and remove it with [`UIPasteboard.removePasteboardWithName()`](ui-pasteboard/removepasteboardwithname.md).

Reading and writing are both synchronous: once the assignment line has run, the content is on the clipboard; when the reading line returns, what you get is the content. Only recognizing content ([`detectPatternsForPatterns()`](ui-pasteboard/detectpatternsforpatterns.md), [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)) returns a Promise.

**Inheritance**: `EventTarget` → `NSObject` → `UIPasteboard`

For writing copy and paste buttons that do not disturb the user, see the guide [Copying and pasting](../guides/clipboard.md).

## Constructor

Cannot be created with `new`. `new UIPasteboard()` throws `TypeError: Illegal constructor: UIPasteboard is created by the runtime, not by new`. Get instances from the static property and static methods below.

## Static properties

[`UIPasteboard.generalPasteboard`](ui-pasteboard/generalpasteboard.md) <small>read-only</small>

The clipboard shared by the whole system. Every read gives the same object.

## Static methods

| Method | Description |
| --- | --- |
| [`UIPasteboard.pasteboardWithName()`](ui-pasteboard/pasteboardwithname.md) | Gets one of the app's own clipboards by name, and can create it at the same time |
| [`UIPasteboard.pasteboardWithUniqueName()`](ui-pasteboard/pasteboardwithuniquename.md) | Creates one of the app's own clipboards with a name that does not repeat |
| [`UIPasteboard.removePasteboardWithName()`](ui-pasteboard/removepasteboardwithname.md) | Removes one of the app's own clipboards |

## Instance properties

Also inherits the properties of `NSObject`.

About the clipboard itself:

| Property | Description |
| --- | --- |
| [`name`](ui-pasteboard/name.md) <small>read-only</small> | The clipboard's name |
| [`isPersistent`](ui-pasteboard/ispersistent.md) <small>read-only</small> | Whether the content is still there after the app quits |
| [`changeCount`](ui-pasteboard/changecount.md) <small>read-only</small> | A count of content changes |
| [`numberOfItems`](ui-pasteboard/numberofitems.md) <small>read-only</small> | How many items are on the clipboard |
| [`pasteboardTypes`](ui-pasteboard/pasteboardtypes.md) <small>read-only</small> | Which representations the first item has |

Reading and writing by kind of content. Reading these properties fetches the content and may show a [system prompt](#the-system-prompt-when-reading); the `has…` ones only query:

| Property | Description |
| --- | --- |
| [`string`](ui-pasteboard/string.md) | The first piece of text |
| [`strings`](ui-pasteboard/strings.md) | All the text, one string per item |
| [`hasStrings`](ui-pasteboard/hasstrings.md) <small>read-only</small> | Whether there is text |
| [`URL`](ui-pasteboard/url.md) | The first URL |
| [`URLs`](ui-pasteboard/urls.md) | All the URLs |
| [`hasURLs`](ui-pasteboard/hasurls.md) <small>read-only</small> | Whether there is a URL |
| [`image`](ui-pasteboard/image.md) | The first image |
| [`images`](ui-pasteboard/images.md) | All the images |
| [`hasImages`](ui-pasteboard/hasimages.md) <small>read-only</small> | Whether there is an image |
| [`color`](ui-pasteboard/color.md) | The first color |
| [`colors`](ui-pasteboard/colors.md) | All the colors |
| [`hasColors`](ui-pasteboard/hascolors.md) <small>read-only</small> | Whether there is a color |
| [`items`](ui-pasteboard/items.md) | All the content, each item with each of its representations |

## Instance methods

Writing content:

| Method | Description |
| --- | --- |
| [`setItems()`](ui-pasteboard/setitems.md) | Replaces all the content; can set an expiration time and keep the content on this device only |
| [`addItems()`](ui-pasteboard/additems.md) | Adds items at the end |
| [`setValue()`](ui-pasteboard/setvalue.md) | Puts one value under one type, replacing all the content |
| [`setData()`](ui-pasteboard/setdata.md) | Puts a piece of binary data under one type, replacing all the content |

Reading content by type:

| Method | Description |
| --- | --- |
| [`valueForPasteboardType()`](ui-pasteboard/valueforpasteboardtype.md) | The value of one type in the first item |
| [`valuesForPasteboardType()`](ui-pasteboard/valuesforpasteboardtype.md) | The values of one type in several items |
| [`dataForPasteboardType()`](ui-pasteboard/dataforpasteboardtype.md) | The raw bytes of one type |

Only querying, without fetching the content:

| Method | Description |
| --- | --- |
| [`containsPasteboardTypes()`](ui-pasteboard/containspasteboardtypes.md) | Whether certain types are present |
| [`pasteboardTypesForItemSet()`](ui-pasteboard/pasteboardtypesforitemset.md) | Which types each item has |
| [`itemSetWithPasteboardTypes()`](ui-pasteboard/itemsetwithpasteboardtypes.md) | Which items have certain types |
| [`detectPatternsForPatterns()`](ui-pasteboard/detectpatternsforpatterns.md) | Whether the content looks like a URL, a number, a phone number, and so on, without a prompt |

Recognizing and fetching values:

| Method | Description |
| --- | --- |
| [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) | Recognizes URLs, numbers, phone numbers, and so on in the content, and fetches them |

## Events

Listen with `addEventListener()`.

| Event | When it fires |
| --- | --- |
| [`change`](ui-pasteboard/change-event.md) | This app itself changed the content of this clipboard. Does not fire when another app changes it |

## Items and types

The content of a clipboard is a list of **items**. An item is one thing the user copied. [`numberOfItems`](ui-pasteboard/numberofitems.md) is the number of items, and indexes start at 0.

An item can have several **representations** at once. For example, when formatted text is copied, the same item holds both plain text and HTML, and the pasting side picks the one it recognizes. Each representation is identified by a **type identifier** (Uniform Type Identifier): a string iOS uses to state what format a piece of data is in, for example:

| Type identifier | What it is |
| --- | --- |
| `'public.utf8-plain-text'` | Plain text |
| `'public.html'` | HTML |
| `'public.url'` | A URL |
| `'public.png'`, `'public.jpeg'` | An image |
| `'com.example.order'` | A format of your own. Start it with a reversed domain name so it does not clash with anyone else's |

In [`items`](ui-pasteboard/items.md), an item is an object whose keys are type identifiers and whose values are the content of each representation:

```js
[
  { 'public.utf8-plain-text': 'hello', 'public.html': '<b>hello</b>' },
  { 'public.url': new URL('https://example.com/') },
]
```

When writing, a key can be `'automatic'`: the system decides from the value which representations to put; for example, an image is put as PNG, JPEG, and a few others. When reading back there is no `'automatic'` key, only the representations the system put.

## How values map

The value of a representation is one of the following in JS:

| Value on the clipboard | JS |
| --- | --- |
| Text | A string |
| Number | A finite number (not `NaN` or `Infinity`) |
| Boolean | A boolean |
| Date | A `Date` |
| Binary data | A `Blob` |
| Array, dictionary | An array, a plain object, containing only the kinds above |
| URL | A [`URL`](url.md) object |
| Image | A [`UIImage`](ui-image.md) |
| Color | A [`UIColor`](ui-color.md) |
| Formatted text | An [`NSAttributedString`](ns-attributed-string.md) |

The last four can only be the whole value of a representation; they cannot be inside an array or dictionary. When an array or dictionary contains them, or contains another value such as `null`, a function, or a `Map`, the write throws `DataCloneError`, and the message names the position, for example `items[1]["com.example.x"].a[1]: function cannot be put on the pasteboard; …`.

Values read back are of the same kinds. When another app put a value that has no counterpart in JS, that value is left out, and a warning is printed to the console.

## The system prompt when reading

When reading content from the clipboard, if the content was copied by the user in **another app**, the system first shows a prompt asking the user whether to allow this app to paste. **The line reading the content does not return until the user responds.** During this time the app's code does not run: timers do not fire, event callbacks do not run, and the interface does not respond.

Measured once on a device (iPhone 14): reading text copied in another app, the line took 6613 milliseconds to return. That duration is the time from the user seeing the prompt to tapping a button; it depends on the user and has no upper limit.

| Member | Is there a prompt |
| --- | --- |
| Reading [`string`](ui-pasteboard/string.md), [`strings`](ui-pasteboard/strings.md), [`URL`](ui-pasteboard/url.md), [`URLs`](ui-pasteboard/urls.md), [`image`](ui-pasteboard/image.md), [`images`](ui-pasteboard/images.md), [`color`](ui-pasteboard/color.md), [`colors`](ui-pasteboard/colors.md), [`items`](ui-pasteboard/items.md) | Yes, when the content comes from another app |
| [`valueForPasteboardType()`](ui-pasteboard/valueforpasteboardtype.md), [`valuesForPasteboardType()`](ui-pasteboard/valuesforpasteboardtype.md), [`dataForPasteboardType()`](ui-pasteboard/dataforpasteboardtype.md), [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) | Yes, when the content comes from another app |
| The four `has…` properties, [`numberOfItems`](ui-pasteboard/numberofitems.md), [`pasteboardTypes`](ui-pasteboard/pasteboardtypes.md), [`changeCount`](ui-pasteboard/changecount.md) | No |
| [`containsPasteboardTypes()`](ui-pasteboard/containspasteboardtypes.md), [`pasteboardTypesForItemSet()`](ui-pasteboard/pasteboardtypesforitemset.md), [`itemSetWithPasteboardTypes()`](ui-pasteboard/itemsetwithpasteboardtypes.md), [`detectPatternsForPatterns()`](ui-pasteboard/detectpatternsforpatterns.md) | No |
| Reading anything, when the content was written by this app itself | No |
| Writing | No |

Only the prompt when reading `string` was measured on a device; that the other members that fetch content show the prompt comes from iOS's rules and is **not verified on a device**. What is read when the user chooses not to allow in the prompt is **not verified in the simulator**.

So read the content only when the user explicitly wants to paste; see [Recommended approach](../guides/clipboard.md#recommended-approach) in the guide. To know only "is there any" or "is it a URL", use the members that do not fetch the content.

## Examples

The following code starts from a blank app and puts a button on screen. Tapping it puts an order number on the system clipboard: plain text and a URL in the same item.

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const pasteboard = UIPasteboard.generalPasteboard;

  const button = UIButton.buttonWithType('system');
  button.setTitle('Copy Order Number', { forState: ['normal'] });
  button.frame = new CGRect(40, 120, 200, 44);
  page.view.addSubview(button);

  button.addEventListener('click', () => {
    pasteboard.items = [{
      'public.utf8-plain-text': '20261112-0042',
      'public.url': new URL('https://example.com/orders/20261112-0042'),
    }];
    console.log('Copied');
  });
});
```

**Effect**

- A text button "Copy Order Number" appears near the top left of the screen.
- Tapping it prints `Copied` to the console.
- Switch to Notes and paste: `20261112-0042` appears. Switch to the browser's address bar and paste: the URL appears.

This code has not been run as a whole in the simulator. "Reading back what was written gives the same content" was checked in the acceptance tests; the step of pasting in another app is **not verified in the simulator**.

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `UIPasteboard.generalPasteboard` | `UIPasteboard.generalPasteboard` |
| `[UIPasteboard pasteboardWithName:name create:YES]` | `UIPasteboard.pasteboardWithName(name, { create: true })` |
| `pasteboard.string = @"text"` | `pasteboard.string = 'text'` |
| `pasteboard.URL = [NSURL URLWithString:…]` | `pasteboard.URL = 'https://…'`, reads as a string |
| `pasteboard.color = UIColor.redColor` | `pasteboard.color = UIColor.redColor` |
| `pasteboard.items = @[@{…}]` | `pasteboard.items = [{ … }]` |
| `[pasteboard setItems:items options:@{UIPasteboardOptionLocalOnly: @YES}]` | `pasteboard.setItems(items, { localOnly: true })` |
| `NSIndexSet` | An array of indexes, such as `[0, 2]` |
| `NSData` | `Blob` |
| `[pasteboard detectPatternsForPatterns:… completionHandler:…]` | `await pasteboard.detectPatternsForPatterns([…])` |
| Observing `UIPasteboardChangedNotification` | `pasteboard.addEventListener('change', …)` |

`itemProviders`, `setItemProviders:localOnly:expirationDate:`, and `setObjects:` put content with `NSItemProvider` and are not available here; put the same content with [`items`](ui-pasteboard/items.md) and [`setItems()`](ui-pasteboard/setitems.md). `setPersistent:` has had no effect since iOS 10 and is not available here.

Comparison with the browser:

| Browser | Nacre |
| --- | --- |
| `await navigator.clipboard.writeText('text')` | `pasteboard.string = 'text'`, synchronous |
| `await navigator.clipboard.readText()` | `pasteboard.string`, synchronous, and may freeze the interface while waiting for the user to respond |
| `await navigator.clipboard.write([new ClipboardItem({…})])` | `pasteboard.items = [{ … }]`, synchronous |
| `await navigator.clipboard.read()` | `pasteboard.items`, synchronous |
| No equivalent | `has…`, `changeCount`, `detectPatternsForPatterns()` |

## See also

- [Copying and pasting](../guides/clipboard.md): paste buttons, copying images, several representations, the app's own clipboards, recognizing URLs
- [`UIPasteboardChangeEvent`](ui-pasteboard-change-event.md): the event object of the `change` event
- [`DDMatch`](dd-match.md): the phone numbers, addresses, and so on recognized by [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
- [`UIButton`](ui-button.md): the button that triggers copying in the example
- [`application`](application.md): the `active` event, for checking `changeCount` when the app returns to the foreground
- [How the runtime works](how-it-works.md): why the whole interface freezes when one line of code does not return
