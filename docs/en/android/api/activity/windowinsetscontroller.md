---
type: reference
native: "android.view.Window#getInsetsController"
---

# `Activity`: `windowInsetsController` property

The **`windowInsetsController`** read-only property is this activity's [`WindowInsetsController`](../window-insets-controller.md): use it to hide or show the status bar and navigation bar, and to set how they look.

## Value

A [`WindowInsetsController`](../window-insets-controller.md).

- Readable: yes. For the same activity every read gives the same object.
- Writable: no. Assigning to it throws `TypeError`.
- There is one per activity; different activities have different objects.
- After the activity is destroyed it still reads the same object. Its [`systemBarsBehavior`](../window-insets-controller/systembarsbehavior.md) and [`systemBarsAppearance`](../window-insets-controller/systembarsappearance.md) can still be read and written, with no effect; [`hide()`](../window-insets-controller/hide.md) and [`show()`](../window-insets-controller/show.md) throw `InvalidStateError`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const controller = activity.windowInsetsController;
  console.log(controller === activity.windowInsetsController);
  controller.hide(['systemBars']);
});
```

**Effect**

- The console prints `true`.
- The status bar and navigation bar are hidden.

## Corresponding Android API

`Window.getInsetsController()`, written `getWindow().getInsetsController()` in Java; here it hangs directly off the activity.

## See also

- [`WindowInsetsController`](../window-insets-controller.md)
- [`windowInsets`](windowinsets.md): how much of the window the bars take up, and whether they are showing
