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
- **Fields are read-only.** Assigning to them throws `TypeError`, except fields explicitly documented as writable (such as `remaining` on [`ReceiveContentEvent`](receive-content-event.md)).
- **Fields live on the prototype, not on the event object itself.** `Object.keys(event)`, `{ ...event }`, and `JSON.stringify(event)` don't include them. To store or log them, read them one by one.
- **A listener's parameter is typed by the event name.** In `view.addEventListener('touchstart', (e) => e.pointers)`, `e` is a `MotionEvent` with no type conversion needed. With a misspelled event name, `e` is a plain `Event`, and reading a field specific to the event is a type error. When a variable's type is a union of several classes (such as `WebSocket | View`), `addEventListener()` sometimes can't be called on it, and the type check reports `This expression is not callable`: write the calls separately, or treat it as an `EventTarget` first.

```js
application.addEventListener('activitycreate', (ev) => {
  const box = new View(ev.activity);
  box.addEventListener('touchstart', (e) => {
    console.log(e instanceof MotionEvent, Object.keys(e).includes('pointers'), e.pointers.length);
  });
  box.dispatchEvent(new MotionEvent('touchstart', { pointers: [{ x: 10, y: 20 }] }));
});
```

**Effect**: prints `true false 1`: `pointers` can be read, but isn't in `Object.keys()`.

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
| [`ActivityEvent`](activity-event.md) | `activitycreate`, `activitydestroy`, and lifecycle events of `application` |
| [`OpenURLEvent`](open-url-event.md) | `openurl` of `application` |
| [`TrimMemoryEvent`](trim-memory-event.md) | `trimmemory` of `application` |
| [`BackEvent`](back-event.md) | `backstart` and `backprogress` of `Activity` |
| [`WindowInsetsEvent`](window-insets-event.md) | `insetschange` of `View` |
| [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) | `insetsanimationprepare`, `insetsanimationstart`, and `insetsanimationend` of `View` |
| [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md) | `insetsanimationprogress` of `View` |
| **Views and lists** | |
| [`ScrollEvent`](scroll-event.md) | `scroll` of `View`, `ScrollView`, `HorizontalScrollView`, and `RecyclerView` |
| [`ScrollStateEvent`](scroll-state-event.md) | `scrollstatechange` of `RecyclerView` |
| **Touch and input** | |
| [`MotionEvent`](motion-event.md) | `touchstart`, `touchmove`, `touchend`, and `touchcancel` of `View` |
| [`TouchInterceptEvent`](touch-intercept-event.md) | `touchintercept` of `ViewGroup` |
| [`InputEvent`](input-event.md) | `beforeinput` and `input` of `EditText` |
| [`EditorActionEvent`](editor-action-event.md) | `editoraction` of `EditText` |
| [`ReceiveContentEvent`](receive-content-event.md) | `receivecontent` of `View` |
| [`AccessibilityActionEvent`](accessibility-action-event.md) | `accessibilityaction` of `View` |
| **System features** | |
| [`BiometricAuthHelpEvent`](biometric-auth-help-event.md) | `authhelp` of `BiometricManager` |
| [`LocationChangeEvent`](location-change-event.md) | `locationchange` of `LocationManager` |
| [`NotificationEvent`](notification-event.md) | `notificationclick`, `notificationaction`, and `notificationdismiss` of `NotificationManager` |
| [`ChannelBlockChangeEvent`](channel-block-change-event.md) | `channelblockchange` of `NotificationManager` |
| [`NetworkEvent`](network-event.md) | `available` and `lost` of `ConnectivityManager` |
| [`NetworkCapabilitiesEvent`](network-capabilities-event.md) | `capabilitieschange` of `ConnectivityManager` |
| [`NetworkBlockedEvent`](network-blocked-event.md) | `blockedstatuschange` of `ConnectivityManager` |
| **Web pages** | |
| [`WebResourceRequestEvent`](web-resource-request-event.md) | `overrideurlloading` of `WebView` |
| [`WebViewPageEvent`](web-view-page-event.md) | `pagestarted`, `pagecommitvisible`, and `pagefinished` of `WebView` |
| [`WebViewErrorEvent`](web-view-error-event.md) | `receivederror` of `WebView` |
| [`WebViewHttpErrorEvent`](web-view-http-error-event.md) | `receivedhttperror` of `WebView` |
| [`WebViewRenderProcessGoneEvent`](web-view-render-process-gone-event.md) | `renderprocessgone` of `WebView` |
| [`WebViewTitleEvent`](web-view-title-event.md) | `receivedtitle` of `WebView` |
| [`WebViewProgressEvent`](web-view-progress-event.md) | `progresschanged` of `WebView` |
| [`WebViewConsoleMessageEvent`](web-view-console-message-event.md) | `consolemessage` of `WebView` |
| [`WebViewCreateWindowEvent`](web-view-create-window-event.md) | `createwindow` of `WebView` |
| [`WebMessageEvent`](web-message-event.md) | `message` of `WebMessagePort` |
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
