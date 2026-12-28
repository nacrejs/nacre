# Guides (Android)

Each guide walks through getting one thing done on Android, step by step. For the details of a particular property or method, see the [API documentation](../api/README.md).

## Getting started

| Page | Description |
| --- | --- |
| [Building an Android app](your-own-app.md) | Build an Android app that uses Nacre from scratch: create the project, install the packages, generate the project, install it on a phone |
| [Configuring the app: name, icon, launch screen, languages](project-config.md) | The Android settings in `nacre.config.json`, and the images for the icon and launch screen |

## App and activities

| Page | Description |
| --- | --- |
| [Handling activities and their lifecycle](activities.md) | Build the interface when an activity arrives, do work when an activity goes to the background, returns to the foreground, or is destroyed, and handle configuration changes and memory warnings |
| [Handling the back key and back gesture](back.md) | Let JS take over the back key and animate along with the back gesture |
| [Handling links that open the app](open-links.md) | Receive a link that opens the app and go to the matching interface |
| [Requesting runtime permissions](permissions.md) | Declare permissions, check whether the App has them when needed, ask the user, and handle the user saying no |
| [Handling errors in one place](handle-errors.md) | Catch uncaught exceptions and unhandled `Promise` rejections in one place |
| [Building dialogs and menus from views](overlays.md) | Build dialogs, menus, and hints from views on top of the activity, and handle closing on an outside tap and the back key |

## Views and layout

| Page | Description |
| --- | --- |
| [Placing views on the screen](views.md) | Create views, build the tree, put it in an activity, hide and remove views |
| [Laying out with layout containers](layouts.md) | Position child views with `LinearLayout`, `FrameLayout`, and `ConstraintLayout` |
| [Avoiding system bars and display cutouts](window-insets.md) | Use window insets to keep content from being covered by the status bar, navigation bar, and camera cutout |
| [Building a scrollable page](scrolling.md) | Build a scrollable page with `ScrollView` |
| [Building a list](lists.md) | Build lists, grids, and staggered grids with `RecyclerView` |
| [Drag to reorder and swipe to delete](list-drag-and-swipe.md) | Let list items be dragged to reorder and swiped away to delete |

## Text, images, appearance

| Page | Description |
| --- | --- |
| [Displaying text](text.md) | Display text with `TextView`: size, color, font, alignment, line count, and ellipsis |
| [Displaying images](images.md) | Read image files, display images, play animated images |
| [Setting backgrounds, rounded corners, borders, and shadows](appearance.md) | Use `Drawable` to set backgrounds, rounded corners, borders, and gradients, cast shadows by elevation, and apply blur |

## Touch and input

| Page | Description |
| --- | --- |
| [Responding to touch and gestures](touch.md) | Tap, long press, drag, fling, two-finger pinch zoom |
| [Building a text input](text-input.md) | Let the user enter text with `EditText` and handle the keyboard's action key |
| [Moving the interface with the keyboard](keyboard.md) | Make content follow the keyboard as it shows and hides |

## Animation

| Page | Description |
| --- | --- |
| [Making views move](animation.md) | Build animations with `animate()`, `ValueAnimator`, and `requestAnimationFrame()` |

## Web pages

| Page | Description |
| --- | --- |
| [Displaying web pages](web-pages.md) | Load and display web pages with native `WebView` and `WebSettings` |
| [Exchanging messages between a web page and the app](web-page-messaging.md) | Bidirectional messaging using `WebMessage` and `WebMessagePort` |
| [Managing a web page's sign-in state](web-login.md) | Managing cookies and origin storage with `CookieManager` and `WebStorage` |

## Data

| Page | Description |
| --- | --- |
| [Saving user settings](save-settings.md) | Store small pieces of data with `application.storage` |
| [Reading and writing files](files.md) | Read and write files with `application.fileSystem` |

## System features

| Page | Description |
| --- | --- |
| [Authenticating the user with a fingerprint, the face or the screen lock](biometrics.md) | Check whether it can be used, show the system's dialog, handle failures by their reason |
| [Letting the user pick photos, saving images to the gallery](photos.md) | The system's photo picker, writing an image into the gallery, keeping access to picked images |
| [Getting the location](location.md) | Ask for the location permission, get one position, follow positions while the activity is in front |
| [Posting notifications](notifications.md) | Create a channel, ask for permission, post, handle taps and swipes |
| [Remote push notifications (FCM)](push.md) | Get an FCM token, receive messages and taps, and subscribe to topics with `@nacrejs/android-push` |
| [Scanning barcodes and QR codes](barcode.md) | Live CameraX preview scanning and offline static image barcode decoding |

## Accessibility

| Page | Description |
| --- | --- |
| [Making the screen reader read your interface correctly](accessibility.md) | Give views names and states for the screen reader, and handle overlays and reading order |

## Native modules

| Page | Description |
| --- | --- |
| [Writing your own native module](native-modules.md) | Write a native module in Kotlin to hand the app's own or third-party native capabilities to JS |
| [Calling native modules from JS](call-native-modules.md) | Using native modules from JS: calling methods, handling native errors, listening for events |

## Web standards

The guides below cover the APIs that follow the Web standards for their names and how they are written.

| Page | Description |
| --- | --- |
| [Getting data from the network](fetch.md) | `fetch()` |
| [Reading a response as it downloads](streaming-response.md) | Reading `response.body` |
| [Building and parsing URLs](urls.md) | `URL`, `URLSearchParams` |
| [Sending and receiving messages with WebSocket](websocket.md) | `WebSocket` |
| [Delaying and repeating code](timers.md) | Timers |
| [Measuring how long code takes](measure-time.md) | `performance.now()` |
| [Generating random numbers and unique IDs](random.md) | `crypto` |
| [Converting between text and bytes](text-and-bytes.md) | `TextEncoder`, `TextDecoder` |
| [Formatting numbers and currency by locale](format-numbers.md) | `Intl.NumberFormat` |
| [Formatting dates and times by locale](format-dates.md) | `Intl.DateTimeFormat` |
