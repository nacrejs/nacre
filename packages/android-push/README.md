# @nacrejs/android-push

Firebase Cloud Messaging remote push notifications for [Nacre](https://github.com/nacrejs/nacre) on Android.

```sh
npm install https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-push-0.2.0.tgz
```

Place your Firebase Android config at `assets/google-services.json` (`nacre generate` copies `assets/` into the generated Android app, and `@nacrejs/android-push` initializes Firebase lazily on demand using the client entry matching `applicationId`).

```js
import { getToken, onMessage } from '@nacrejs/android-push';

const off = onMessage((message) => {
  console.log(message.data);
});

const token = await getToken();
```

For visible notification channels and permission prompts on Android 13+, use `application.notificationManager` and `activity.requestPermissions(['android.permission.POST_NOTIFICATIONS'])`.

License: MIT.
