---
type: reference
native: Event
status: partial
---

# `Event`

**`Event`** represents an event: what happened (the event name), whom it was dispatched to, and whether it can be canceled. It is the base class of all event objects; what a listener receives is an `Event` or a subclass. It is provided by the runtime as a global class; you can construct one yourself with `new Event(type, { cancelable })` and dispatch it with [`dispatchEvent()`](event-target/dispatchevent.md).

Events that carry other data are its subclasses, with extra fields on top of it, for example [`ErrorEvent`](error-event.md) and [`MotionEvent`](motion-event.md). For all subclasses, see [Events with fields](#events-with-fields).

**Inheritance**: `Event`

## Constructor

[`Event()`](event/constructor.md)

Creates an event object.

## Instance properties

| Property | Description |
| --- | --- |
| [`type`](event/type.md) <small>read-only</small> | The event name |
| [`cancelable`](event/cancelable.md) <small>read-only</small> | Whether `preventDefault()` has an effect |
| [`target`](event/target.md) <small>read-only</small> | The object the event was dispatched to |
| [`currentTarget`](event/currenttarget.md) <small>read-only</small> | Same as `target`, because there is no bubbling |
| [`defaultPrevented`](event/defaultprevented.md) <small>read-only</small> | Whether a listener called `preventDefault()` and it took effect |

## Instance methods

| Method | Description |
| --- | --- |
| [`preventDefault()`](event/preventdefault.md) | Cancels the event's default action |
| [`stopImmediatePropagation()`](event/stopimmediatepropagation.md) | Listeners later on the same object no longer run |
| [`stopPropagation()`](event/stoppropagation.md) | Does nothing, because there is no bubbling |

## Events fired by the system can't be canceled

For events fired by the system, `cancelable` is always `false`: by the time the callback runs, the thing has already happened, and `preventDefault()` has no effect. The exception is events where the system asks on the spot and needs an answer immediately; each says so on its own page. `application`'s `error` and `unhandledrejection` have `cancelable` set to `true`.

## Events with fields

An event that carries data beyond `type` and `target` is a subclass of `Event`. Each combination of fields is one class: all touch events on a view are [`MotionEvent`](motion-event.md), which carries `pointers`, `actionIndex`, and other fields; a view's `click` carries no data and is a plain `Event`.

- **Every subclass is a global class.** You can check it with `instanceof`, build one with `new`, and fire it with `dispatchEvent()` to try a listener. The second constructor argument gives the field values; fields not given take their defaults. `cancelable` is given there too. The values are converted by each field's type, the same as elsewhere in the API: numbers with `Number()`, strings with `String()`, native objects are not converted; a value that can't be converted throws `TypeError`. Each constructor page says how its fields are converted.
- **Fields are read-only.** Assigning to them throws `TypeError`. The only writable one is `view` of [`RecyclerViewCreateEvent`](recycler-view-create-event.md): the system needs a new cell on the spot, and the listener writes the view it built into this field.
- **Fields live on the prototype, not on the event object itself.** `Object.keys(event)`, `{ ...event }`, and `JSON.stringify(event)` don't include them. To store or log them, read them one by one.
- **A listener's parameter is typed by the event name.** In `view.addEventListener('touchstart', (e) => e.pointers)`, `e` is a `MotionEvent` with no type conversion needed. With a misspelled event name, `e` is a plain `Event`, and reading a field specific to the event is a type error. When a variable's type is a union of several classes (such as `WebSocket | View`), `addEventListener()` sometimes can't be called on it, and the type check reports `This expression is not callable`: write the calls separately, or treat it as an `EventTarget` first.

```js
const box = new View();
box.addEventListener('touchstart', (e) => {
  console.log(e instanceof MotionEvent, Object.keys(e).includes('pointers'), e.pointers.length);
});
box.dispatchEvent(new MotionEvent('touchstart', { pointers: [{ x: 10, y: 20 }] }));
```

**Effect**: prints `true false 1`: `pointers` can be read, but isn't in `Object.keys()`. **Not verified on a device.**

Subclasses and the events that use them:

| Class | Events |
| --- | --- |
| **Web standards** | |
| [`CustomEvent`](custom-event.md) | Native module events |
| [`MessageEvent`](message-event.md) | `message` of `WebSocket` |
| [`CloseEvent`](close-event.md) | `close` of `WebSocket` |
| [`ErrorEvent`](error-event.md) | `error` of `application` and `WebSocket` |
| [`PromiseRejectionEvent`](promise-rejection-event.md) | `unhandledrejection` of `application` |
| **App and activities** | |
| [`ActivityEvent`](activity-event.md) | `activitycreate` and `activitydestroy` of `application` |
| [`OpenURLEvent`](open-url-event.md) | `openurl` of `application` |
| [`TrimMemoryEvent`](trim-memory-event.md) | `trimmemory` of `application` |
| [`BackEvent`](back-event.md) | `backstart` and `backprogress` of `Activity` |
| [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) | `windowinsetsanimationprepare`, `windowinsetsanimationstart`, and `windowinsetsanimationend` of `Activity` |
| [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md) | `windowinsetsanimationprogress` of `Activity` |
| **Touch and input** | |
| [`MotionEvent`](motion-event.md) | `touchstart`, `touchmove`, `touchend`, and `touchcancel` of `View` |
| [`TouchInterceptEvent`](touch-intercept-event.md) | `touchintercept` of `ViewGroup` |
| [`GestureDetectorEvent`](gesture-detector-event.md) | `down`, `showpress`, `singletapup`, `longpress`, `singletapconfirmed`, `doubletap`, and `doubletapevent` of `GestureDetector` |
| [`GestureDetectorPanEvent`](gesture-detector-pan-event.md) | `pan` of `GestureDetector` |
| [`GestureDetectorFlingEvent`](gesture-detector-fling-event.md) | `fling` of `GestureDetector` |
| [`ScaleGestureEvent`](scale-gesture-event.md) | `scalebegin`, `scale`, and `scaleend` of `ScaleGestureDetector` |
| [`BeforeInputEvent`](before-input-event.md) | `beforeinput` of `EditText` |
| [`ImeActionEvent`](ime-action-event.md) | `imeaction` of `EditText` |
| [`AccessibilityActionEvent`](accessibility-action-event.md) | `accessibilityaction` of `View` |
| **Lists** | |
| [`RecyclerViewCreateEvent`](recycler-view-create-event.md) | `createview` of `RecyclerView` |
| [`RecyclerViewBindEvent`](recycler-view-bind-event.md) | `bindview` of `RecyclerView` |
| [`RecyclerViewScrollEvent`](recycler-view-scroll-event.md) | `scroll` of `RecyclerView` |
| [`RecyclerViewItemEvent`](recycler-view-item-event.md) | `itemdragstart`, `itemdragend`, `itemswipestart`, and `itemswipeend` of `RecyclerView` |
| [`RecyclerViewItemOffsetEvent`](recycler-view-item-offset-event.md) | `itemdragmove` and `itemswipemove` of `RecyclerView` |
| [`RecyclerViewItemMoveEvent`](recycler-view-item-move-event.md) | `itemmove` of `RecyclerView` |
| [`RecyclerViewItemDismissEvent`](recycler-view-item-dismiss-event.md) | `itemdismiss` of `RecyclerView` |
| **Web pages** | |
| [`WebContentsWillNavigateEvent`](web-contents-will-navigate-event.md) | `will-navigate` |
| [`WebContentsDidNavigateEvent`](web-contents-did-navigate-event.md) | `did-navigate` |
| [`WebContentsDidFailLoadEvent`](web-contents-did-fail-load-event.md) | `did-fail-load` |
| [`WebContentsIpcMessageEvent`](web-contents-ipc-message-event.md) | `ipc-message` |
| [`WebContentsPreloadErrorEvent`](web-contents-preload-error-event.md) | `preload-error` |
| [`WebContentsPageTitleUpdatedEvent`](web-contents-page-title-updated-event.md) | `page-title-updated` |
| [`WebContentsConsoleMessageEvent`](web-contents-console-message-event.md) | `console-message` |
| [`WebContentsRenderProcessGoneEvent`](web-contents-render-process-gone-event.md) | `render-process-gone` |
| **Data** | |
| [`SharedPreferencesChangeEvent`](shared-preferences-change-event.md) | `change` of `SharedPreferences` |

## Examples

```js
application.addEventListener('beforelogout', (e) => {
  console.log(e.type, e.cancelable, e.target === application);
  e.preventDefault();
});

const event = new Event('beforelogout', { cancelable: true });
application.dispatchEvent(event);
console.log(event.defaultPrevented);
```

**Result**: Prints `beforelogout true true` and then `true`.

## See also

- [`EventTarget`](event-target.md)
