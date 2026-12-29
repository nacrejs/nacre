# Controls, Input, File Panels, and Drag & Drop

This guide covers standard AppKit desktop controls and interactions: buttons, text input, menus, open/save panels, pasteboards, and native `NSView` drag-and-drop destinations.

## Buttons and Text Editing

- **`NSButton`**: handles clicks via the `action` event, with `title` and `bezelStyle`.
- **`NSTextField`**: serves as both single-line input and static text label (disable `isEditable`, `isBordered`, and `drawsBackground`), emitting `change`, `action`, and `end`.
- **`NSTextView`**: multi-line rich text editor mounted inside an `NSScrollView`, supporting `allowsUndo`, `textStorage` (`NSMutableAttributedString`), and `insertText`.

## Menus and Pasteboard

- **Context and main menus**: build `NSMenu` and `NSMenuItem` (listening to `action`), then assign them to `application.mainMenu` or any `view.menu`.
- **Pasteboard (`NSPasteboard`)**: read and write UTF-8 strings, `Blob` payloads, `URL`, or `NSImage` instances via `NSPasteboard.generalPasteboard` or `pasteboardWithUniqueName()`.

## Open and Save Panels

`NSOpenPanel` and `NSSavePanel` accept `UTType` filters and present asynchronously as window sheets:

```js
const panel = NSOpenPanel.openPanel();
panel.canChooseFiles = true;
panel.allowedContentTypes = [UTType.typeWithFilenameExtension('png')].filter(Boolean);
const response = await panel.beginSheetModalForWindow(win);
if (response === 'OK') {
  console.log(panel.URLs.map((u) => u.pathname));
}
```

## Drag & Drop on `NSView`

Any `NSView` (or subclass) can register accepted pasteboard types with `registerForDraggedTypes` and subscribe to native `NSDraggingDestination` events:

```js
dropZone.registerForDraggedTypes(['public.utf8-plain-text', 'public.file-url']);

dropZone.addEventListener('draggingentered', (e) => {
  e.dropOperation = 'copy';
});

dropZone.addEventListener('performdragoperation', (e) => {
  const pb = e.draggingPasteboard;
  const text = pb?.stringForType('public.utf8-plain-text');
  if (!text) e.preventDefault();
});
```

`draggingentered` and `draggingupdated` read `event.dropOperation` synchronously, while `preparefordragoperation` and `performdragoperation` can reject a drop by calling `event.preventDefault()`.
