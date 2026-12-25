---
type: reference
native: android.content.ClipboardManager
status: partial
---

# `ClipboardManager`

**`ClipboardManager`** represents the phone's system clipboard: the place used when the user copies and pastes. All apps on the phone share one clipboard: what an app puts on it can be pasted in other apps, and what other apps copy can be read by this app. There is one `ClipboardManager` for the whole app, available from [`application.clipboardManager`](application/clipboardmanager.md).

The content on the clipboard is a [`ClipData`](clip-data.md): a description ([`ClipDescription`](clip-description.md)) plus one or more items, each of which is text, HTML or a URL.

**Inheritance**: `EventTarget` → `ClipboardManager`

## Constructor

It can't be created with `new`. `new ClipboardManager()` throws `TypeError`. Use [`application.clipboardManager`](application/clipboardmanager.md); every read returns the same object.

## Instance properties

| Property | Description |
| --- | --- |
| [`primaryClip`](clipboard-manager/primaryclip.md) | The content on the clipboard; write a `ClipData` to put it there, write `null` to clear it |
| [`primaryClipDescription`](clipboard-manager/primaryclipdescription.md) <small>read-only</small> | What the content on the clipboard is, without fetching the content itself |

## Events

| Event | Dispatched when |
| --- | --- |
| [`primaryclipchange`](clipboard-manager/primaryclipchange-event.md) | The content on the clipboard changed, whether this app or another app changed it |

## The user sees a notice when the clipboard is read

From Android 12, when reading [`primaryClip`](clipboard-manager/primaryclip.md) fetches content another app put there, the system shows a notice at the bottom of the screen telling the user that this app read the clipboard. When you only need to know whether there is text on the clipboard (for example, to decide whether to show a "Paste" button), read [`primaryClipDescription`](clipboard-manager/primaryclipdescription.md): it doesn't fetch the content, so there is no notice.

While the app is not in the foreground and has no focus, reading `primaryClip` gives `null`.

## Examples

### Copy an order number and read it back

Starting from a blank app, put a piece of text on the clipboard and read it back.

```js
const cm = application.clipboardManager;
cm.addEventListener('primaryclipchange', () => {
  console.log('Clipboard changed');
});

cm.primaryClip = new ClipData({ label: 'Order number', items: [{ text: 'A-1024' }] });

const clip = cm.primaryClip;
if (clip !== null) {
  console.log(clip.description.label, clip.items[0].text);
}
```

**Effect**

- The console prints `Order number A-1024`.
- Then it prints `Clipboard changed`.
- Long-pressing a text field in another app and choosing "Paste" pastes `A-1024`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(ClipboardManager.class)` | `application.clipboardManager` |
| `cm.getPrimaryClip()` | `cm.primaryClip` |
| `cm.setPrimaryClip(clip)` | `cm.primaryClip = clip` |
| `cm.clearPrimaryClip()` | `cm.primaryClip = null` |
| `cm.getPrimaryClipDescription()` | `cm.primaryClipDescription` |
| `cm.hasPrimaryClip()` | `cm.primaryClipDescription !== null` |
| `cm.addPrimaryClipChangedListener(l)` | `cm.addEventListener('primaryclipchange', …)` |

## See also

- [`ClipData`](clip-data.md): the content on the clipboard
- [`ClipDescription`](clip-description.md): the description of the content
- [`Application`](application.md): `clipboardManager` is attached to it
