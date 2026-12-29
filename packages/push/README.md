# @nacrejs/push

Remote push notifications for [Nacre](https://github.com/nacrejs/nacre): register with Apple, get the device token, and handle silent pushes.

```sh
npm install https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-push-0.2.0.tgz
```

Installing the package is what adds `application.remoteNotifications` to your app. It needs the `aps-environment` entitlement: put it in `nacre.config.json`, and sign with a provisioning profile that has Push Notifications enabled.

```json
{ "entitlements": { "aps-environment": "development" } }
```

```js
const token = await application.remoteNotifications.register();
// send the token to your server
```

Visible notifications (banners, sounds) arriving and being tapped are reported by [`@nacrejs/user-notifications`](https://github.com/nacrejs/nacre/tree/main/packages/user-notifications).

License: MIT.
