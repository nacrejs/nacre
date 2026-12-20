# Copying and pasting

This guide shows how to implement "Copy" and "Paste" with [`UIPasteboard`](../api/ui-pasteboard.md): put text and images on the system clipboard, read content the user copied, put one thing in several representations at once, put content that expires, pass content only within the app, and read without disturbing the user. Details of each member are on the [`UIPasteboard`](../api/ui-pasteboard.md) reference page.

## Recommended approach

- **Write to the clipboard only when the user chooses "Copy".** The clipboard belongs to the user and may hold something they just copied. Don't write to it automatically at launch or in the background.
- **Read the content only when the user explicitly wants to paste**, for example when they tap a "Paste" button in the app. The members that fetch content, such as [`string`](../api/ui-pasteboard/string.md), [`URL`](../api/ui-pasteboard/url.md), [`image`](../api/ui-pasteboard/image.md), and [`items`](../api/ui-pasteboard/items.md), show a system prompt when the content came from another app, and the UI freezes until the user responds (see [The system prompt when reading](../api/ui-pasteboard.md#the-system-prompt-when-reading)). When the user tapped a button, the prompt is expected, and during the few seconds the UI is frozen they are looking at the prompt.
- **Don't read the content at launch, on returning to the foreground, or in a timer.** Otherwise the user sees an "Allow Paste" prompt as soon as they open the app, and the whole UI freezes until they respond.
- **To find out whether there is something to paste, read [`hasStrings`](../api/ui-pasteboard/hasstrings.md), [`hasURLs`](../api/ui-pasteboard/hasurls.md), or [`hasImages`](../api/ui-pasteboard/hasimages.md).** They only query, without fetching the content, so no prompt appears. Use them to decide whether the "Paste" button is enabled.
- **To find out whether the content is a URL or a number, use [`detectPatternsForPatterns()`](../api/ui-pasteboard/detectpatternsforpatterns.md).** It doesn't fetch the content either; see [Open a link from the clipboard](#open-a-link-from-the-clipboard).
- **To find out whether the content changed, compare [`changeCount`](../api/ui-pasteboard/changecount.md).** It doesn't fetch the content either.
- **Put content passed only within the app on the app's own clipboard.** It doesn't take over the user's system clipboard, and reading it shows no prompt; see [Copy and paste only within the app](#copy-and-paste-only-within-the-app).

## First example

Start from a blank app and add a "Copy" button and a "Paste" button.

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
  copy.setTitle('Copy order number', { forState: ['normal'] });
  copy.frame = new CGRect(40, 120, 200, 44);
  page.view.addSubview(copy);
  copy.addEventListener('click', () => {
    pasteboard.string = '20261112-0042';
    console.log('Copied');
  });

  const paste = UIButton.buttonWithType('system');
  paste.setTitle('Paste', { forState: ['normal'] });
  paste.frame = new CGRect(40, 180, 200, 44);
  page.view.addSubview(paste);
  paste.addEventListener('click', () => {
    if (!pasteboard.hasStrings) {
      console.log('No text on the clipboard');
      return;
    }
    const text = pasteboard.string; // May show a system prompt; returns only after the user responds
    if (text !== null) {
      console.log('Pasted: ' + text);
    }
  });
});
```

**Effect**

- Two text buttons, "Copy order number" and "Paste", appear near the top left of the screen.
- Tapping "Copy order number" prints `Copied` to the console. Pasting in another app gives `20261112-0042`. **Pasting in another app is not verified in the simulator.**
- Tapping "Paste" when there is no text on the clipboard prints `No text on the clipboard`; the content isn't read and no prompt appears.
- Tapping "Paste" when there is text reads and prints it; when the content came from another app, the system shows a prompt first.

After reading `hasStrings`, you still need to check whether `string` is `null`: the content may change between the two reads.

This code has not been run as a whole in the simulator. "Text written reads back as the same text" is checked in the acceptance tests.

The sections below reuse `pasteboard` from here.

## Clear the clipboard

```js
pasteboard.string = null;
console.log(pasteboard.string, pasteboard.hasStrings);
```

**Result**: The clipboard is cleared, and the console prints `null false`.

This clears the entire system clipboard, including content the user copied in other apps.

## Copy an image

```js
/** @param {UIImage} image */
function copyImage(image) {
  pasteboard.image = image;
}

/** @param {UIImageView} imageView */
function pasteImage(imageView) {
  if (!pasteboard.hasImages) {
    console.log('No image on the clipboard');
    return;
  }
  const image = pasteboard.image; // May show a system prompt
  if (image !== null) {
    imageView.image = image;
  }
}
```

**Effect**

- After `copyImage()`, the clipboard holds this image and the previous content is gone. Pasting in another app gives this image. **Pasting in another app is not verified in the simulator.**
- `pasteImage()` puts the first image on the clipboard into the image view. What is read is a new `UIImage` with the same pixel size as the one put in.
- When the clipboard holds several images, [`images`](../api/ui-pasteboard/images.md) reads all of them.

## Offer one thing in several representations

One item can hold several representations at once, each marked with a type identifier for its format. The pasting side picks the one it recognizes: Notes takes the text, the browser takes the URL, and your own app takes the complete data.

```js
pasteboard.items = [
  {
    'public.utf8-plain-text': 'Order 20261112-0042',
    'public.url': new URL('https://example.com/orders/20261112-0042'),
    'com.example.shop.order': { id: '20261112-0042', total: 128, paid: true },
  },
];

const order = pasteboard.valueForPasteboardType('com.example.shop.order');
console.log(pasteboard.numberOfItems, pasteboard.string, order);
```

**Effect**

- The clipboard has 1 item with 3 representations. The console prints `1 Order 20261112-0042 {id: "20261112-0042", total: 128, paid: true}`.
- Reading content the app just put there itself shows no system prompt.
- Pasting in Notes gives the text `Order 20261112-0042`. **Pasting in another app is not verified in the simulator.**

Name your own types with a reversed domain name, such as `com.example.shop.order`, so they don't clash with anyone else's. For what values can be put, see [How values map](../api/ui-pasteboard.md#how-values-map). To find out only which representations an item has, without fetching the content, use [`pasteboardTypesForItemSet()`](../api/ui-pasteboard/pasteboardtypesforitemset.md).

## Put content that expires

Content such as a verification code or a one-time link shouldn't stay on the clipboard for long. Write it with [`setItems()`](../api/ui-pasteboard/setitems.md) and give the moment it expires:

```js
/** @param {string} code */
function copyCode(code) {
  pasteboard.setItems([{ 'public.utf8-plain-text': code }], {
    expirationDate: new Date(Date.now() + 60_000),
    localOnly: true,
  });
}
```

**Effect**

- The verification code is put on the system clipboard and cleared by the system after 60 seconds: afterward [`numberOfItems`](../api/ui-pasteboard/numberofitems.md) is 0 and `string` is `null`.
- `localOnly: true`: the code is not synced to the user's other devices through Universal Clipboard. **Cross-device syncing is not verified in the simulator.**

## Copy and paste only within the app

Moving something from one place to another within the app (for example, copying a card and pasting it on another page) doesn't need to go through the system clipboard. Use the app's own clipboard: it doesn't overwrite what the user has on the system clipboard, and reading it shows no system prompt.

```js
const cards = UIPasteboard.pasteboardWithName('com.example.shop.cards', { create: true });
if (cards !== null) {
  cards.items = [{ 'com.example.shop.card': { id: 7, title: 'Weekend list' } }];
  console.log(cards.valueForPasteboardType('com.example.shop.card'));
}
```

**Effect**: Prints `{id: 7, title: "Weekend list"}`. The content of the system clipboard doesn't change.

- Getting it again by the same name gives the same clipboard, so when two pages of the app each get it by this name, they get the same content.
- When it is no longer needed, remove it with [`removePasteboardWithName()`](../api/ui-pasteboard/removepasteboardwithname.md).
- For something used only during this run, [`pasteboardWithUniqueName()`](../api/ui-pasteboard/pasteboardwithuniquename.md) gets a new clipboard whose name won't clash.

## Open a link from the clipboard

When the user has copied a URL, show an "Open copied link" button when they return to the app, and read the content only after they tap it. To check whether it is a URL, use [`detectPatternsForPatterns()`](../api/ui-pasteboard/detectpatternsforpatterns.md): it doesn't fetch the content, so it shows no system prompt.

```js
/** @param {UIViewController} page */
function addOpenLinkButton(page) {
  const open = UIButton.buttonWithType('system');
  open.setTitle('Open copied link', { forState: ['normal'] });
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
      const url = values.probableWebURL; // May show a system prompt
      if (url !== undefined) {
        application.openURL(url);
      }
    });
  });
}
```

**Effect**

- When the app returns to the foreground, the button appears if the text on the clipboard looks like a URL, and is hidden if it doesn't. This step shows no system prompt.
- Tapping the button shows a system prompt first when the content came from another app; after the user allows it, the URL opens in the browser.
- This code has not been run as a whole in the simulator. "A URL is recognized when the text looks like one, and what the recognized value is" is checked in the acceptance tests.

The same approach recognizes phone numbers, email addresses, dates, amounts of money, and so on; for the recognized values, see [`detectValuesForPatterns()`](../api/ui-pasteboard/detectvaluesforpatterns.md).

## Did the content change while the user was away

When another app modifies the clipboard, this app receives no event. To know whether the content changed while the user was away, compare `changeCount` when returning to the foreground:

```js
let seen = pasteboard.changeCount;

application.addEventListener('active', () => {
  if (pasteboard.changeCount !== seen) {
    seen = pasteboard.changeCount;
    console.log('Clipboard content changed');
  }
});
```

**Result**: When the user switches to another app, copies something, and switches back, `Clipboard content changed` is printed.

This code reads only `changeCount`, so no system prompt appears. After detecting a change, don't go on to read `string`, or the user sees a prompt as soon as they return to the app. A good approach is to enable the "Paste" button and wait for the user to tap it.

## Get notified when your own code changes the clipboard

After the app writes to the clipboard itself, the clipboard fires a [`change`](../api/ui-pasteboard/change-event.md) event, which carries the types this change added and removed:

```js
pasteboard.addEventListener('change', (e) => {
  console.log('Changed, count is now ' + pasteboard.changeCount + ', ' + e.typesAdded.length + ' types added');
});

pasteboard.string = 'New content';
```

**Result**: Two lines `Changed, count is now …` are printed, with the same count in both. On a device, one write fires the event twice, so the work in the callback must tolerate running repeatedly.

## See also

- [`UIPasteboard`](../api/ui-pasteboard.md)
- [`DDMatch`](../api/dd-match.md): the recognized phone numbers, addresses, and so on
- [`UIButton`](../api/ui-button.md): the buttons in the example
- [`UIImageView`](../api/ui-image-view.md): displays a pasted image
- [`application`](../api/application.md): the `active` event and `openURL()`
