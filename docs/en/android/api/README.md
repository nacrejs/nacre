# Nacre API documentation (Android)

This is the reference for every API Nacre provides to JS on Android, written for JS developers building Android apps with Nacre. Each page covers one class or one group of capabilities: what it represents, how to write it, what you get after writing it, and where it can go wrong.

If you're new to Nacre, read [How the runtime works](how-it-works.md) and [Native classes](native-classes.md) first, then look up other pages as needed. To build an app of your own from scratch, see the guide [Building an Android app](../guides/your-own-app.md).

## Which APIs there are

The APIs fall into two kinds:

- **Defined by the runtime itself**: `application`, `console`, `fetch`, timers, local storage, `WebView`, and so on. Nacre decides their names and how they are written. The Web-standard ones among them (`fetch`, `URL`, `WebSocket`, `Event`, and so on) follow the Web standards for their names and how they are written; see [Web standards](#web-standards) below.
- **Android native classes**: `View`, `TextView`, `LinearLayout`, and so on. They use the Java class names directly, and property and method names correspond to Android's documentation. The end of every class page and member page gives the corresponding Java form.

**Only what is listed under "Reference" below is available.** Java classes that aren't listed don't exist in JS; reading their names throws `ReferenceError`. Capabilities of the app's own native code and of third-party native SDKs must first be wrapped as a native module and then called from [`application.nativeModules`](native-modules.md); see [Writing your own native module](../guides/native-modules.md).

## How to read these docs

- Each class has a **class page**: what it is, what it inherits from, and a list of all its properties, methods, and events, one sentence each. Each member's own page has its value, parameters, return value, what it throws, and examples.
- To see how to use these classes to get something done, read the [guides](../guides/README.md).
- The "Effect" or "Result" after each piece of code describes what you see when it runs.
- All on-screen lengths are in native physical pixels (`px`); see [Units](units.md).

## Type checking while you write code

`@nacrejs/types` ships the Android type definitions; the entry point is `@nacrejs/types/android`. In `tsconfig.json`, write:

```json
{
  "compilerOptions": {
    "types": ["@nacrejs/types/android"]
  }
}
```

Or write this on the first line of the entry file:

```js
/// <reference types="@nacrejs/types/android" />
```

Installing the package without writing either of these has no effect: the types aren't picked up. A project uses the types of one platform only; `@nacrejs/types` and `@nacrejs/types/android` can't be referenced together. For the full steps, see [Building an Android app](../guides/your-own-app.md).

## Reference

Grouped by purpose, in the same order as the sidebar on the left.

### Getting started

| Page | Description |
| --- | --- |
| [How the runtime works](how-it-works.md) | How code is run, how activities come and go, events, errors, argument conversion |
| [CLI reference](cli.md) | The `nacre` command: creating a project, generating its project, running on a phone or emulator, checking what is missing |
| [Native classes](native-classes.md) | Class and member names, the four kinds of members, views being free and attached, inheritance |
| [Units](units.md) | Lengths are in native pixels (`px`), times in milliseconds, angles in degrees |
| [Enums](enums.md) | Java enums and integer bitmask constants |
| [Colors](colors.md) | Colors are written as 32-bit ARGB integers (with `Color` constants) |

### App and activities

| Page | Description |
| --- | --- |
| [`Application`](application.md) | The running app, the global `application` |
| [`ActivityEvent`](activity-event.md) | Event object for `activitycreate`, `activitydestroy`, and lifecycle events |
| [`OpenURLEvent`](open-url-event.md) | The event object for when the app is opened by a link |
| [`TrimMemoryEvent`](trim-memory-event.md) | The event object for when the system asks the app to release memory |
| [`Activity`](activity.md) | An activity: a window created by the system, on which the interface is placed |
| [`BackEvent`](back-event.md) | The event object of the back gesture |
| [`Choreographer`](choreographer.md) | VSync frame callback scheduler: `Choreographer.getInstance()` |
| [`WindowInsets`](window-insets.md) | Which edges of the window the status bar, navigation bar, display cutout, and keyboard occupy |
| [`WindowInsetsType`](window-insets-type.md) | Bitmask constants for system bars, IME, and display cutout types |
| [`WindowInsetsEvent`](window-insets-event.md) | Event object for `insetschange` |
| [`WindowInsetsController`](window-insets-controller.md) | Hides and shows the status bar and navigation bar, sets whether their icons are dark |
| [`Insets`](insets.md) | How much each of the four edges occupies (`px`) |
| [`WindowInsetsAnimation`](window-insets-animation.md) | One keyboard show or hide animation |
| [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) | The event object for a keyboard animation starting or ending |
| [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md) | The event object for each frame of a keyboard animation |

### Views and layout

| Page | Description |
| --- | --- |
| [`View`](view.md) | The base class of everything on the screen |
| [`ViewMeasureSpec`](view-measure-spec.md) | Measure specification encoder/decoder for `View.measure()` |
| [`ViewGroup`](view-group.md) | The base class of containers that can hold any number of child views |
| [`LinearLayout`](linear-layout.md) | Arranges child views in a row or a column |
| [`FrameLayout`](frame-layout.md) | Stacks child views on top of each other and positions them by alignment |
| [`ConstraintLayout`](constraint-layout.md) | Positions child views with constraints |
| [`ScrollView`](scroll-view.md) | One piece of content that scrolls vertically |
| [`HorizontalScrollView`](horizontal-scroll-view.md) | One piece of content that scrolls horizontally |
| [`ScrollEvent`](scroll-event.md) | Event object for scroll offset changes |
| [`LayoutParams`](layout-params.md) | Base layout parameters for a view inside its parent |
| [`MarginLayoutParams`](margin-layout-params.md) | Layout parameters with margins |
| [`LinearLayoutParams`](linear-layout-params.md) | Layout parameters for `LinearLayout` (`weight`, `gravity`) |
| [`FrameLayoutParams`](frame-layout-params.md) | Layout parameters for `FrameLayout` (`gravity`) |
| [`ConstraintLayoutParams`](constraint-layout-params.md) | Constraint layout parameters for `ConstraintLayout` |
| [`Gravity`](gravity.md) | Alignment and direction bitmask constants |

### Lists

| Page | Description |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | A list that builds only the visible rows and reuses them as it scrolls |
| [`RecyclerAdapter`](recycler-adapter.md) | JS-driven adapter for creating and binding list items |
| [`RecyclerLayoutManager`](recycler-layout-manager.md) | Base class for `RecyclerView` layout managers |
| [`LinearLayoutManager`](linear-layout-manager.md) | Arranges the list in a row or a column |
| [`GridLayoutManager`](grid-layout-manager.md) | Arranges the list as a grid |
| [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md) | Arranges the list as a staggered grid |
| [`StaggeredGridLayoutManagerParams`](staggered-grid-layout-manager-params.md) | Layout parameters for `StaggeredGridLayoutManager` items |
| [`ScrollStateEvent`](scroll-state-event.md) | Event object for `RecyclerView` scroll state changes |
| [`RecyclerItemDecoration`](recycler-item-decoration.md) | Item offsets and custom item decorations |
| [`DividerItemDecoration`](divider-item-decoration.md) | Standard divider item decoration |
| [`RecyclerItemAnimator`](recycler-item-animator.md) | Base class for `RecyclerView` item animators |
| [`DefaultItemAnimator`](default-item-animator.md) | The default animation when list items are added, removed, or moved |
| [`SnapHelper`](snap-helper.md) | Base helper for snapping scroll positions |
| [`LinearSnapHelper`](linear-snap-helper.md) | Snaps items to center |
| [`PagerSnapHelper`](pager-snap-helper.md) | Snaps one page at a time |
| [`ItemTouchHelper`](item-touch-helper.md) | Drag-to-reorder and swipe-to-dismiss touch helper |

### Text, images, appearance

| Page | Description |
| --- | --- |
| [`TextView`](text-view.md) | Displays text |
| [`Typeface`](typeface.md) | A font |
| [`SpannableStringBuilder`](spannable-string-builder.md) | Mutable rich text buffer with styled and clickable spans |
| [`ForegroundColorSpan`](foreground-color-span.md) | Text foreground color span |
| [`BackgroundColorSpan`](background-color-span.md) | Text background highlight span |
| [`AbsoluteSizeSpan`](absolute-size-span.md) | Absolute font size span |
| [`RelativeSizeSpan`](relative-size-span.md) | Relative font size multiplier span |
| [`StyleSpan`](style-span.md) | Bold / italic style span |
| [`UnderlineSpan`](underline-span.md) | Underline style span |
| [`StrikethroughSpan`](strikethrough-span.md) | Strikethrough style span |
| [`TypefaceSpan`](typeface-span.md) | Custom `Typeface` span |
| [`ClickableSpan`](clickable-span.md) | Clickable span dispatching `click` events |
| [`ImageView`](image-view.md) | Displays an image |
| [`AImageDecoder`](a-image-decoder.md) | Decodes an image file or bytes into a bitmap or animated drawable |
| [`BitmapFactory`](bitmap-factory.md) | Decodes a `Bitmap` or reads bounds from bytes or files |
| [`Bitmap`](bitmap.md) | A decoded image or mutable pixel canvas backing |
| [`Rect`](rect.md) | Integer pixel rectangle |
| [`RectF`](rect-f.md) | Floating-point pixel rectangle |
| [`Matrix`](matrix.md) | 3x3 2D transformation matrix |
| [`Color`](color.md) | 32-bit ARGB color constants and channel helpers |
| [`ColorStateList`](color-state-list.md) | Color mapping keyed by view state |
| [`Drawable`](drawable.md) | The base class of things that can be drawn on a view |
| [`ColorDrawable`](color-drawable.md) | Fills the area with one color |
| [`GradientDrawable`](gradient-drawable.md) | A solid or gradient shape, with rounded corners and a border |
| [`RippleDrawable`](ripple-drawable.md) | Ripple touch feedback drawable |
| [`BitmapDrawable`](bitmap-drawable.md) | Draws a bitmap |
| [`AnimatedImageDrawable`](animated-image-drawable.md) | Plays an animated image |
| [`Canvas`](canvas.md) | 2D vector, bitmap, and text drawing onto a mutable `Bitmap` |
| [`Paint`](paint.md) | Color, stroke, shader, blend mode, and font styling for `Canvas` |
| [`Path`](path.md) | Multi-contour vector path of lines, curves, and geometric shapes |
| [`Shader`](shader.md) | Abstract base class for paint shaders |
| [`LinearGradient`](linear-gradient.md) | Linear gradient shader |
| [`RadialGradient`](radial-gradient.md) | Radial gradient shader |
| [`SweepGradient`](sweep-gradient.md) | Sweep (angular) gradient shader |
| [`BitmapShader`](bitmap-shader.md) | Bitmap pattern tiling shader |
| [`ComposeShader`](compose-shader.md) | Combines two shaders using a blend mode |
| [`ColorFilter`](color-filter.md) | Base class for paint color filters |
| [`PorterDuffColorFilter`](porter-duff-color-filter.md) | Single-color PorterDuff tint filter |
| [`ColorMatrix`](color-matrix.md) | 4x5 RGBA color transform matrix |
| [`ColorMatrixColorFilter`](color-matrix-color-filter.md) | Color filter driven by a `ColorMatrix` |
| [`MaskFilter`](mask-filter.md) | Base class for paint mask filters |
| [`BlurMaskFilter`](blur-mask-filter.md) | Blur mask filter for shadows and feathering |

### Touch and input

| Page | Description |
| --- | --- |
| [`MotionEvent`](motion-event.md) | The event object of touch events |
| [`TouchInterceptEvent`](touch-intercept-event.md) | The event object of parent touch interception queries |
| [`VelocityTracker`](velocity-tracker.md) | Tracks velocity of touch gestures |
| [`ScaleGestureDetector`](scale-gesture-detector.md) | Detects pinch scaling gestures |
| [`ScaleGestureEvent`](scale-gesture-event.md) | Event object for pinch scaling gestures |
| [`EditText`](edit-text.md) | A text input |
| [`InputType`](input-type.md) | Input content and keyboard type bitmask constants |
| [`EditorInfo`](editor-info.md) | IME action and editor option constants |
| [`InputEvent`](input-event.md) | Synchronous interception and change events on `EditText` |
| [`EditorActionEvent`](editor-action-event.md) | Event object for IME action keys |
| [`ReceiveContentEvent`](receive-content-event.md) | The event object for a view receiving content (pasting, an image from the keyboard, drag and drop) |

### Animation

| Page | Description |
| --- | --- |
| [`requestAnimationFrame()`](request-animation-frame.md) | Runs code once before the next frame is drawn |
| [`Animator`](animator.md) | The base class of animations |
| [`ValueAnimator`](value-animator.md) | Computes a series of values over a period of time |
| [`ObjectAnimator`](object-animator.md) | Changes a view's property over a period of time |
| [`BaseInterpolator`](base-interpolator.md) | The base class of interpolators: how an animation's speed varies |
| [`LinearInterpolator`](linear-interpolator.md) | Constant speed |
| [`AccelerateInterpolator`](accelerate-interpolator.md) | Faster and faster |
| [`DecelerateInterpolator`](decelerate-interpolator.md) | Slower and slower |
| [`AccelerateDecelerateInterpolator`](accelerate-decelerate-interpolator.md) | Speeds up, then slows down |
| [`AnticipateInterpolator`](anticipate-interpolator.md) | Pulls back a little, then moves forward |
| [`OvershootInterpolator`](overshoot-interpolator.md) | Overshoots, then comes back |
| [`AnticipateOvershootInterpolator`](anticipate-overshoot-interpolator.md) | Pulls back first, overshoots, then comes back |
| [`BounceInterpolator`](bounce-interpolator.md) | Bounces a few times at the end |
| [`CycleInterpolator`](cycle-interpolator.md) | Swings back and forth |
| [`PathInterpolator`](path-interpolator.md) | Varies along a curve |

### Web pages

| Page | Description |
| --- | --- |
| [`WebView`](web-view.md) | Android native web view |
| [`WebViewCompat`](web-view-compat.md) | `WebViewFeature`, document-start JavaScript injection, and `ScriptHandler` |
| [`WebSettings`](web-settings.md) | Scripting, cache, zoom, and User-Agent settings for `WebView` |
| [`CookieManager`](cookie-manager.md) | Reading, writing, and clearing cookies: `CookieManager.getInstance()` |
| [`WebStorage`](web-storage.md) | Querying and clearing origin storage: `WebStorage.getInstance()` |
| [`WebBackForwardList`](web-back-forward-list.md) | Snapshot of back/forward navigation history |
| [`WebHistoryItem`](web-history-item.md) | Single navigation history entry |
| [`WebMessage`](web-message.md) | Message payload and transferred ports for channel messaging |
| [`WebMessagePort`](web-message-port.md) | Native endpoint of an HTML5 message channel |
| [`WebResourceRequestEvent`](web-resource-request-event.md) | Cancelable event before loading a URL |
| [`WebViewPageEvent`](web-view-page-event.md) | Events for page start, commit, and finish |
| [`WebViewErrorEvent`](web-view-error-event.md) | Resource or network error event |
| [`WebViewHttpErrorEvent`](web-view-http-error-event.md) | HTTP 4xx/5xx error response event |
| [`WebViewRenderProcessGoneEvent`](web-view-render-process-gone-event.md) | Cancelable event when the renderer process exits or crashes |
| [`WebViewTitleEvent`](web-view-title-event.md) | Document title change event |
| [`WebViewProgressEvent`](web-view-progress-event.md) | Page loading progress event |
| [`WebViewConsoleMessageEvent`](web-view-console-message-event.md) | Page console log event |
| [`WebViewCreateWindowEvent`](web-view-create-window-event.md) | Request to open a new window |
| [`WebMessageEvent`](web-message-event.md) | Event when a `WebMessagePort` receives a message |

### Data

| Page | Description |
| --- | --- |
| [`SharedPreferences`](shared-preferences.md) | Local storage: `application.storage` |
| [`SharedPreferencesChangeEvent`](shared-preferences-change-event.md) | The event object for a value in local storage changing |
| [`KeyStore`](key-store.md) | Hardware-backed key store and encryption: `application.keyStore` |
| [`FileSystem`](file-system.md) | Reading and writing files: `application.fileSystem` |
| [`ContentResolver`](content-resolver.md) | Reading and writing content by an address such as `content://`: `application.contentResolver` |
| [`MediaStore`](media-store.md) | The addresses and column names of the shared media collections: photos, videos, music, downloads |

### System features

| Page | Description |
| --- | --- |
| [`ClipboardManager`](clipboard-manager.md) | The system clipboard: `application.clipboardManager` |
| [`ClipData`](clip-data.md) | What is on the clipboard: a description and one or more items |
| [`ClipDescription`](clip-description.md) | A clip's label, MIME types and when it was put on the clipboard |
| [`Build`](build.md) | The phone's model, maker and system version |
| [`AutofillManager`](autofill-manager.md) | An activity's autofill: `activity.autofillManager` |
| [`BiometricManager`](biometric-manager.md) | Checks hardware availability and triggers authentication: `application.biometricManager` |
| [`BiometricAuthHelpEvent`](biometric-auth-help-event.md) | The event object for a hint the system gives during authentication |
| [`LocationManager`](location-manager.md) | Location: `application.locationManager` |
| [`ALocation`](a-location.md) | A position: latitude and longitude, accuracy, time |
| [`LocationChangeEvent`](location-change-event.md) | The event object for new positions |
| [`NotificationManager`](notification-manager.md) | Local notifications: `application.notificationManager` |
| [`NotificationChannel`](notification-channel.md) | A notification channel: what the user turns notifications on and off by in Settings |
| [`ANotification`](a-notification.md) | A notification |
| [`NotificationEvent`](notification-event.md) | The event object for a notification tapped or swiped away |
| [`ChannelBlockChangeEvent`](channel-block-change-event.md) | The event object for the user turning a notification channel off or on |
| [`ConnectivityManager`](connectivity-manager.md) | Network connectivity status and default network callbacks: `application.connectivityManager` |
| [`Network`](network.md) | Network instance handle |
| [`NetworkCapabilities`](network-capabilities.md) | Snapshot of a network's transports, capability flags, and bandwidth |
| [`NetworkEvent`](network-event.md) | The event object for a default network becoming available or lost |
| [`NetworkCapabilitiesEvent`](network-capabilities-event.md) | The event object for default network capability changes |
| [`NetworkBlockedEvent`](network-blocked-event.md) | The event object for default network blocked-status changes |
| [`Toast`](toast.md) | A line of text the system shows for a few seconds and then takes away |

### Accessibility

| Page | Description |
| --- | --- |
| [`AccessibilityManager`](accessibility-manager.md) | Whether accessibility services such as the screen reader are on: `application.accessibilityManager` |
| [`AccessibilityActionEvent`](accessibility-action-event.md) | The event object for an action a screen reader user did on a view |

### Native modules

| Page | Description |
| --- | --- |
| [`application.nativeModules`](native-modules.md) | Calls the app's own and third-party native modules |
| [`NativeModule`](native-module.md) | One native module |

### Web standards

The APIs below follow the Web standards for their names and how they are written.

| Page | Description |
| --- | --- |
| [`EventTarget`](event-target.md) | The base class of objects that can dispatch events |
| [`Event`](event.md) | An event object |
| [`CustomEvent`](custom-event.md) | An event you dispatch yourself, carrying data |
| [`ErrorEvent`](error-event.md) | An uncaught exception |
| [`PromiseRejectionEvent`](promise-rejection-event.md) | An unhandled `Promise` rejection |
| [`DOMException`](dom-exception.md) | A named error |
| [`fetch()`](fetch.md) | Makes network requests |
| [`Request`](request.md), [`Response`](response.md), [`Headers`](headers.md) | Requests, responses, and headers |
| [`Blob`](blob.md) | A piece of binary data |
| [`ReadableStream`](readable-stream.md), [`ReadableStreamDefaultReader`](readable-stream-default-reader.md) | Reading a response while it downloads |
| [`AbortController`](abort-controller.md), [`AbortSignal`](abort-signal.md) | Canceling requests |
| [`URL`](url.md), [`URLSearchParams`](url-search-params.md) | Building and parsing URLs |
| [`WebSocket`](websocket.md), [`MessageEvent`](message-event.md), [`CloseEvent`](close-event.md) | Long-lived connections |
| [Timers](timers.md) | `setTimeout`, `setInterval` |
| [`performance`](performance.md) | Measuring time |
| [`Intl.NumberFormat`](intl.md), [`Intl.DateTimeFormat`](intl-date.md), [`Intl.PluralRules`](intl-plural.md) | Formatting numbers and dates and selecting plural rules by locale |
| [`crypto`](crypto.md) | Random numbers and unique IDs |
| [`SubtleCrypto`](subtle-crypto.md), [`CryptoKey`](crypto-key.md) | Digests, encryption, signing, key derivation |
| [`TextEncoder`](text-encoder.md), [`TextDecoder`](text-decoder.md) | Converting between text and bytes |
| [`atob`, `btoa`, `structuredClone`](web-globals.md) | Base64 and deep copies |
