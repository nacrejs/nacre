# Remote push notifications (FCM)

This guide covers setting up Firebase Cloud Messaging (FCM) remote push notifications on Android with `@nacrejs/android-push`: preparing and placing `google-services.json`, initializing lazily to get a device token, receiving messages, handling notification taps, and managing topic subscriptions.

- Requires Google Play services and a Firebase project; vendor push channels for mainland China OEMs are not included.
- Notification permissions and notification channels are not duplicated here: continue using the core [`requestPermissions()`](../api/activity.md) and [`NotificationManager`](../api/notification-manager.md); see [Posting notifications](notifications.md).

## Installation and configuration

Install the capability package:

```sh
npm install -D https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-push-0.2.0.tgz
```

Register an Android app in Firebase Console with a package name matching `applicationId` in `nacre.config.json`, download `google-services.json`, and place it at `assets/google-services.json` in your project root. Running `nacre generate` bundles it automatically (`assets/app/google-services.json`).

Firebase Messaging auto-initialization is disabled by default (`firebase_messaging_auto_init_enabled` is `false`): Firebase is not initialized before JS calls this module (or the process is woken in the background by FCM).

## Getting and deleting the token

```js
import { getToken, deleteToken, onToken } from '@nacrejs/android-push';

const offToken = onToken((token) => {
  // Send the token to your server when first issued or rotated
  console.log('FCM token changed:', token);
});

const token = await getToken();
```

Call `deleteToken()` to invalidate the current registration token for this app instance:

```js
await deleteToken();
```

## Controlling auto-initialization

Auto-initialization starts disabled. To allow (or pause) FCM auto-initialization after the user accepts your privacy policy:

```js
import { getAutoInitEnabled, setAutoInitEnabled } from '@nacrejs/android-push';

if (!getAutoInitEnabled()) {
  setAutoInitEnabled(true);
}
```

## Receiving messages and notification taps

Register message and tap listeners at the top level of `main.js`, and check in `activitycreate` whether the app was cold-started from a system notification:

```js
import {
  getInitialNotification,
  onMessage,
  onNotificationOpen,
} from '@nacrejs/android-push';

onMessage((message) => {
  // Arrives for foreground messages, or background data messages waking the process
  console.log(message.messageId, message.data, message.notification);
});

onNotificationOpen((tap) => {
  // User tapped an FCM system notification while an activity was alive
  console.log('tapped:', tap.messageId, tap.data);
});

application.addEventListener('activitycreate', () => {
  const initial = getInitialNotification();
  if (initial !== null) {
    console.log('launched from push:', initial.messageId, initial.data);
  }
}, { once: true });
```

`getInitialNotification()` consumes the cold-start payload on first read; calling it again returns `null`.

## Subscribing to topics

Topic names must match Firebase's pattern (`[a-zA-Z0-9-_.~%]{1,900}`):

```js
import { subscribeToTopic, unsubscribeFromTopic } from '@nacrejs/android-push';

await subscribeToTopic('market-alerts');
await unsubscribeFromTopic('market-alerts');
```

## See also

- [Posting notifications](notifications.md): creating channels, requesting `POST_NOTIFICATIONS`, and posting local notifications
- [Configuring the app](project-config.md): configuring `applicationId` and `permissions`
