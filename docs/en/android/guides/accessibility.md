# Make the screen reader read your interface correctly

This guide covers how to make your app usable for people who use a screen reader: give views names, types and states for the screen reader to read out, read out the selected tab, expanded content, the value of a slider and the position in a list, mark headings, add actions for the screen reader, combine several views into one, skip decoration, handle overlays, make changes get read out, adjust the reading order, and find out whether the screen reader is on.

The **screen reader** (TalkBack) is the screen reader built into Android, for users who can't see the screen well. While it is on, whichever view on the screen the user's finger touches, the screen reader stops there and reads it out; a double tap is what counts as a click. The place where the screen reader stops is called the **focus point**.

## Recommended practice

- **A button that has only an icon and no text must have `contentDescription`.** Otherwise the screen reader has nothing to read. The name says what it is ("Refresh balance"), not a type such as "button".
- **For buttons, switches and checkboxes made of views, write `accessibilityRole`; for ones that can be checked, also write `accessibilityChecked`, and update it yourself when it changes.** Only then does the screen reader know what it is and whether it is checked.
- **Write `stateDescription` for other states that change, and update it yourself when it changes.** It doesn't follow the interface.
- **Write `isSelected` on the selected tab, `accessibilityExpanded` on folded content, and `accessibilityRangeInfo` on a slider made of views.** The screen reader has ready-made ways of reading them, so there is no need to put them together in `stateDescription`.
- **For things only a swipe or a drag can do (swipe to delete, drag to reorder), give an action in `accessibilityActions`.** Screen reader users can't make these gestures.
- **For a row made of several pieces of text, write `isScreenReaderFocusable = true` on the outer view.** The screen reader stops once and reads the whole row.
- **When an overlay appears, write `importantForAccessibility = 'noHideDescendants'` on the content behind it, and `accessibilityPaneTitle` on the overlay.** Change it back when it closes.
- **While the screen reader is on, don't let things move or disappear by themselves.** Use `application.accessibilityManager` to tell whether the screen reader is on, and `getRecommendedTimeoutMillis()` to work out how long a notice should stay.

## A first example

Starting from a blank app, build an activity with a heading, a balance and a refresh button, and make the screen reader read each one correctly.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  page.setPadding(48, 32, 48, 32);

  const title = new TextView(activity);
  title.text = 'My account';
  title.setTextSize(0, 72);
  title.isAccessibilityHeading = true;

  const row = new LinearLayout(activity);
  row.orientation = 'horizontal';
  row.isScreenReaderFocusable = true;
  const label = new TextView(activity);
  label.text = 'Balance';
  const amount = new TextView(activity);
  amount.text = '$ 1,280.00';
  const amountParams = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  amountParams.setMargins(16, 0, 0, 0);
  row.addView(label);
  row.addView(amount, amountParams);

  const refresh = new TextView(activity);
  refresh.text = '↻';
  refresh.setTextSize(0, 64);
  refresh.contentDescription = 'Refresh balance';
  refresh.accessibilityRole = 'button';

  const status = new TextView(activity);
  status.accessibilityLiveRegion = 'polite';

  refresh.addEventListener('click', () => {
    amount.text = '$ 1,300.00';
    status.text = 'Balance updated';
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

**Effect**

- On the screen, from top to bottom: the heading "My account", a row "Balance $ 1,280.00", and a ↻ symbol; after tapping ↻, the balance becomes $ 1,300.00, and "Balance updated" appears below.
- With the screen reader on: "My account" is marked as a heading; the balance row is stopped on once, and both pieces of text are read together; when it stops on ↻ it says "Refresh balance, button" and doesn't read the symbol; after tapping refresh, the screen reader says "Balance updated" by itself.

To try one of the sections below on its own, create the page and icon inside `activitycreate` first, then put that section's code after them:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  const icon = new TextView(activity);
  icon.text = '↻';
  page.addView(icon);
  activity.setContentView(page);
  // Put the section's code here
});
```

## Name a button that has only an icon

```js
icon.contentDescription = 'Refresh balance';
icon.addEventListener('click', () => {
  console.log('Refresh');
});
```

**Effect**: When the screen reader stops on `icon`, it says "Refresh balance".

- [`contentDescription`](../api/view.md#instance-properties) is the **name** the screen reader reads: what this view is.
- A view with a name is always a focus point, even if it can't be tapped and has no text; after the name is cleared (write `null` or `''`), the system decides again whether it is a stop.
- It can be written while the view is free; when the view is put in an activity, it is handed to the system.

## Say what it is

For a button or a switch made of views, the screen reader says only the name, and doesn't know whether it is a button or a switch. Tell it with [`accessibilityRole`](../api/view.md#instance-properties); for one that can be checked, also say whether it is checked with [`accessibilityChecked`](../api/view.md#instance-properties):

```js
const toggle = new TextView(activity);
toggle.text = 'Notifications';
toggle.accessibilityRole = 'switch';
toggle.accessibilityChecked = false;
toggle.addEventListener('click', () => {
  toggle.accessibilityChecked = !toggle.accessibilityChecked;
});
```

**Effect**: When the screen reader stops on `toggle`, it says "off", "Notifications" and "switch"; after a double tap it says "on".

- The type names follow the web's WAI-ARIA `role`: `'button'`, `'checkbox'`, `'radio'`, `'switch'`, `'img'` and so on; for all of them, see `accessibilityRole`.
- For types the table doesn't have (a tab, a link, a card), write the word the screen reader says in [`accessibilityRoleDescription`](../api/view.md#instance-properties): with `tab.accessibilityRoleDescription = 'Tab'`, the screen reader says "Tab" instead of the type's own word.
- They only change how the screen reader reads the view, not how it looks or behaves: how the switch looks, and what happens after a tap, are still up to the app.
- On the cells of a list, write them in [`bindview`](../api/recycler-view.md#events). While the screen reader is on, writing them for the first time on a cell already showing, outside `bindview` and `createview`, only takes effect after the cell scrolls out and is used to fill another item.

## Read out a state that changes

For states other than checked, the screen reader doesn't know them; write them in [`stateDescription`](../api/view.md#instance-properties):

```js
const download = new TextView(activity);
download.text = 'Offline map';
download.stateDescription = 'Not downloaded';
download.addEventListener('click', () => {
  download.stateDescription = 'Downloading';
});
```

**Effect**: When the screen reader stops on `download`, it says "Not downloaded" first, then "Offline map"; after a tap, the state it says becomes "Downloading".

When the state changes, write the new value yourself. For a position in a list such as "Item 1 of 3", use what [Lists and tables](#lists-and-tables) below describes, and the screen reader says it by itself.

## The selected item

For the one currently chosen in a row of tabs or a group of segmented buttons, write [`isSelected`](../api/view.md#instance-properties):

```js
const tabs = new LinearLayout(activity);
tabs.orientation = 'horizontal';
tabs.accessibilityRole = 'tablist';
/** @type {TextView[]} */
const items = [];
for (const name of ['Bills', 'Stats']) {
  const tab = new TextView(activity);
  tab.text = name;
  tab.accessibilityRoleDescription = 'Tab';
  tab.isSelected = name === 'Bills';
  tab.addEventListener('click', () => {
    for (const other of items) other.isSelected = other === tab;
  });
  items.push(tab);
  tabs.addView(tab);
}
```

**Effect**: When the screen reader stops on "Bills" it says it is the selected tab; after tapping "Stats", the selected one becomes "Stats".

- Writing it on a parent changes the views inside it too, as on Android: when a tab is made of an icon and a text view, write it on the outer one.
- It only changes the state, not the look: what the selected tab looks like is drawn by the app itself.

## Expanded and collapsed

For a folded explanation or a drop-down menu, say whether it is expanded or collapsed with [`accessibilityExpanded`](../api/view.md#instance-properties), and offer `'expand'` or `'collapse'` in [`accessibilityActions`](../api/view.md#instance-properties):

```js
const more = new LinearLayout(activity);
const detail = new TextView(activity);
detail.text = 'The fee is 0.1% of the amount.';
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

**Effect**: The screen reader says this block is "collapsed"; when the user chooses "expand", the explanation appears and the screen reader says "expanded".

`accessibilityExpanded` only exists from Android 16, so check `'accessibilityExpanded' in more` first; on older systems the screen reader doesn't say the expanded state, and the actions still work.

## Sliders and progress bars

For a slider or progress bar made of views, tell the screen reader the value and limits with [`accessibilityRangeInfo`](../api/view.md#instance-properties), and change it in `accessibilityaction` when a screen reader user adjusts the value:

```js
const brightness = new View(activity);
brightness.layoutParams = new LayoutParams(200, 40);
brightness.contentDescription = 'Brightness';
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

**Effect**: The screen reader says "Brightness", "slider" and the current percentage; swiping up or down changes the value by 10; giving a value directly sets it to that value.

- Giving a value directly is the `'setProgress'` action, with the value in the event's [`arguments`](../api/accessibility-action-event/arguments.md). Put it in `accessibilityActions` so that the screen reader knows the value can be set this way.
- When the value changes while the view is in an activity, the runtime tells the screen reader once after 200 milliseconds, as the system's progress bars do.
- For a progress bar that doesn't know its progress and keeps spinning, write `{ type: 'indeterminate' }` (Android 16 and later).

## Lists and tables

The screen reader doesn't know that a list which isn't a [`RecyclerView`](../api/recycler-view.md) is a list. Write [`accessibilityCollectionInfo`](../api/view.md#instance-properties) on the container and [`accessibilityCollectionItemInfo`](../api/view.md#instance-properties) on each item:

```js
const steps = new LinearLayout(activity);
steps.orientation = 'vertical';
steps.accessibilityCollectionInfo = { rowCount: 3, columnCount: 1 };
['Fill in', 'Check', 'Done'].forEach((name, i) => {
  const step = new TextView(activity);
  step.text = name;
  step.accessibilityCollectionItemInfo = { rowIndex: i };
  steps.addView(step);
});
```

**Effect**: When the screen reader enters this block it says it is a list of 3 items, and on "Check" it says item 2.

`RecyclerView` tells the screen reader its number of rows and the position of each cell by itself, so there is no need to write them; to change them (not counting a heading row, say), write `accessibilityCollectionInfo` on the list and the cells' `accessibilityCollectionItemInfo` in [`bindview`](../api/recycler-view.md#events).

## Mark headings

```js
const section = new TextView(activity);
section.text = 'Recent transactions';
section.isAccessibilityHeading = true;
```

**Effect**: `section` is marked as a heading. A user with a screen reader can jump from one heading directly to the next, to quickly find the sections of the activity.

## Treat a row as one thing

A row of a list, or a card, is often made of several `TextView`s. By default the screen reader stops on them one by one; write [`isScreenReaderFocusable`](../api/view.md#instance-properties) on the outer view, and it stops once and reads them together:

```js
const tradeRow = new LinearLayout(activity);
tradeRow.orientation = 'horizontal';
tradeRow.isScreenReaderFocusable = true;
const what = new TextView(activity);
what.text = 'Supermarket';
const howMuch = new TextView(activity);
howMuch.text = '-$ 86.50';
tradeRow.addView(what);
tradeRow.addView(howMuch);
```

**Effect**: The screen reader stops on this row and reads "Supermarket" and "-$ 86.50" in one go.

## Add actions for the screen reader

Swiping a row open to reveal "Delete", pressing and dragging to reorder: screen reader users can't make these gestures, because while the screen reader is on, sliding a finger across the screen moves between views. Write these things into [`accessibilityActions`](../api/view.md#instance-properties), and the screen reader lists them in its own actions menu:

```js
const trade = new TextView(activity);
trade.text = 'Supermarket -$ 86.50';
trade.accessibilityActions = [
  { custom: 'hide', label: 'Hide this transaction' },
  { custom: 'report', label: 'Report a problem' },
];
trade.addEventListener('accessibilityaction', (ev) => {
  if (ev.custom === 'hide') trade.visibility = 'gone';
  if (ev.custom === 'report') console.log('Report a problem');
});
```

**Effect**: When the screen reader stops on this row, the user opens the screen reader's actions menu and sees "Hide this transaction" and "Report a problem"; when they choose the first one, the row disappears.

- `custom` is a name the app makes up, and the event uses it to tell which item was chosen; `label` is the word the screen reader reads.
- For the screen reader's built-in actions (tap, long press, expand, collapse…), use `{ action, label }`: writing `label` replaces the word the screen reader reads. For one the view doesn't do by itself, such as `'expand'` on an ordinary view, do it yourself in [`accessibilityaction`](../api/view.md#events) and then call `preventDefault()`.
- Code can perform an action too: [`performAccessibilityAction('click')`](../api/view.md#instance-methods) is the same as a screen reader user's double tap, and dispatches `accessibilityaction` first. For an action that takes arguments, pass them as the second argument: `performAccessibilityAction('setProgress', { value: 6 })`.
- An action the system adds by itself that would be wrong for a screen reader user (a row that can be tapped, but where a tap means nothing), take away with `{ action: 'click', remove: true }`. Only the screen reader stops offering it; a finger can still tap.

## Skip purely decorative views

For a view that is only decoration and carries no information, write [`importantForAccessibility`](../api/view.md#instance-properties) as `'no'`, and the screen reader doesn't stop on it:

```js
const sparkle = new TextView(activity);
sparkle.text = '✦';
sparkle.importantForAccessibility = 'no';
```

**Effect**: The screen reader skips `sparkle`.

- `TextView` (along with `EditText`) and `RecyclerView` default to `'yes'`; other views default to `'auto'`, and the system decides by whether it can be tapped, has text, or has a name.
- `'no'` affects only this view itself; the child views inside it are as usual. To skip what is inside as well, use `'noHideDescendants'`.

## When an overlay pops up

When an overlay (a popup or bottom sheet made of views) covers the activity, the screen reader can still reach the content under it. Make the screen reader move only within the overlay:

```js
const content = new LinearLayout(activity);
const sheet = new LinearLayout(activity);
sheet.visibility = 'gone';
sheet.accessibilityPaneTitle = 'Choose a payment method';

const open = new TextView(activity);
open.text = 'Pay';
open.addEventListener('click', () => {
  content.importantForAccessibility = 'noHideDescendants';
  sheet.visibility = 'visible';
});

const close = new TextView(activity);
close.text = 'Cancel';
close.addEventListener('click', () => {
  content.importantForAccessibility = 'auto';
  sheet.visibility = 'gone';
});

content.addView(open);
sheet.addView(close);
```

**Effect**

- After tapping "Pay", the sheet appears and the screen reader says the sheet's title, "Choose a payment method"; the screen reader can't reach any view in `content`, and moves only within the sheet.
- After tapping "Cancel", the sheet disappears, the screen reader says the title of the activity's window, and `content` can be reached by the screen reader again.

`'noHideDescendants'` makes `content` and the views inside it disappear from the screen reader; changing back to `'auto'` makes them appear again.

- [`accessibilityPaneTitle`](../api/view.md#instance-properties) is written on the outermost view of the overlay. When a view with a title appears, the screen reader says that title.
- `content` defaults to `'auto'`, so change it back to `'auto'` when closing. If you had written another value to it, change it back to that value.

For how to build an overlay with views, see [Build dialogs and menus with views](overlays.md).

## Make the screen reader read out changes

Text that changes by itself, such as a form's error message or a loading state, may not be where the user's screen reader is. Write [`accessibilityLiveRegion`](../api/view.md#instance-properties), and as soon as the content changes the screen reader says it by itself:

```js
const error = new TextView(activity);
error.setTextColor(0xffd32f2f | 0);
error.accessibilityLiveRegion = 'polite';
error.text = 'Invalid phone number';
```

**Effect**: When the text of `error` changes, the screen reader finishes what it is reading, then says "Invalid phone number".

- `'polite'`: waits for the screen reader to finish before speaking. Most notices use it.
- `'assertive'`: interrupts what is being read and speaks right away. Use it only where not knowing immediately would cause a problem, such as a failed payment.
- `'none'` (default): doesn't speak by itself.

## Say what an input field is for

For the line of description in front of an input field, write [`labelFor`](../api/view.md#instance-properties) pointing to the input field:

```js
const phoneLabel = new TextView(activity);
phoneLabel.text = 'Phone number';
const phone = new EditText(activity);
phoneLabel.labelFor = phone;
page.addView(phoneLabel);
page.addView(phone);
```

**Effect**: When the screen reader stops on the input field, it says "Phone number" as the name of the edit box, so the user knows what the field is for.

`labelFor` takes a view directly, and takes effect only when both views are in the same activity.

## Adjust the reading order

By default the screen reader orders views by their position on the screen. Where ordering by position gets it wrong, such as a two-column layout, change it with [`accessibilityTraversalBefore`](../api/view.md#instance-properties) and [`accessibilityTraversalAfter`](../api/view.md#instance-properties):

```js
const leftTitle = new TextView(activity);
leftTitle.text = 'Income';
const leftValue = new TextView(activity);
leftValue.text = '$ 8,000';
const rightTitle = new TextView(activity);
rightTitle.text = 'Expenses';

leftTitle.accessibilityTraversalBefore = leftValue;
leftValue.accessibilityTraversalBefore = rightTitle;
```

**Effect**: The screen reader says "Income" first, then "$ 8,000", and only then "Expenses", without jumping back and forth between the two columns.

`accessibilityTraversalBefore` is written on the view that is read first, and its value is the view read after it; `accessibilityTraversalAfter` is the other way around. They take effect only when both views are in the same activity.

## A hint on long press

```js
icon.tooltipText = 'Refresh balance';
```

**Effect**: When the user long-presses `icon`, "Refresh balance" is shown next to it. When the view has no `contentDescription`, the screen reader reads this line.

For a button with only an icon, the name is still written in `contentDescription`; [`tooltipText`](../api/view.md#instance-properties) is a supplement for users who can see the screen.

## Hide sensitive content

Besides the screen reader, other accessibility services may be on the phone (such as a password manager), and they can also read the content of the interface. From Android 14, content such as passwords and bank card numbers can be hidden from them:

```js
const cardNumber = new EditText(activity);
if ('accessibilityDataSensitive' in View.prototype) {
  cardNumber.accessibilityDataSensitive = 'yes';
}
```

**Effect**: From Android 14, the content of `cardNumber` is hidden from accessibility services other than the screen reader; on Android 11 to 13 it does nothing.

On Android 11 to 13 views don't have the [`accessibilityDataSensitive`](../api/view.md#instance-properties) property, so check before using it.

## Find out whether the screen reader is on

[`application.accessibilityManager`](../api/application.md#instance-properties) tells you whether the screen reader is on, and sends an event when it is switched on or off:

```js
const manager = application.accessibilityManager;
function update() {
  console.log(manager.isTouchExplorationEnabled ? 'Screen reader on' : 'Screen reader off');
}
update();
manager.addEventListener('touchexplorationenabledchange', update);
```

**Effect**: It first prints the current state; when the user turns the screen reader on or off, it prints once more.

- To tell whether the screen reader is on, look at [`isTouchExplorationEnabled`](../api/accessibility-manager/istouchexplorationenabled.md).
- [`isEnabled`](../api/accessibility-manager/isenabled.md) is "whether any accessibility service is on", and is also `true` while something like a password manager is on, so the user is not necessarily using a screen reader.

While the screen reader is on, stop things that move by themselves, such as an auto-advancing carousel: the content would change while the user is halfway through hearing it.

## Keep self-dismissing UI on screen longer

A notice bar that collapses after a few seconds may be gone before a screen reader user has finished hearing it or had time to tap it. Users can set "time to take action" in the accessibility settings, asking for this kind of interface to stay a little longer. Use [`getRecommendedTimeoutMillis()`](../api/accessibility-manager/getrecommendedtimeoutmillis.md) to work out how long it should stay:

```js
const manager = application.accessibilityManager;
const toast = new TextView(activity);
toast.text = 'Copied to clipboard';
const ms = manager.getRecommendedTimeoutMillis(3000, ['text']);
setTimeout(() => {
  toast.visibility = 'gone';
}, ms);
```

**Effect**: If the user hasn't set "time to take action", `toast` disappears after 3 seconds; if they have, it stays longer.

The second argument says what is in the interface: `'text'` (text), `'icons'` (icons), `'controls'` (controls that can be tapped). The system stores one duration for interface with controls and one for interface without: on a Pixel 6 (Android 17), with the two set to 30000 ms and 60000 ms, passing 5000 gives 30000 for `['controls']` and 60000 for `['text']`.

## Interrupt the screen reader

```js
const manager = application.accessibilityManager;
manager.interrupt();
```

**Effect**: The screen reader stops what it is reading. It does nothing when no accessibility service is on.

To make the screen reader say a new piece of content, use the earlier [`accessibilityLiveRegion`](#make-the-screen-reader-read-out-changes).

## See also

- [`View`](../api/view.md): the screen reader properties are all on views
- [`AccessibilityManager`](../api/accessibility-manager.md): whether the screen reader is on, how long the interface should stay
- [Build dialogs and menus with views](overlays.md): how to build overlays
- [Build an input field](text-input.md): input fields
