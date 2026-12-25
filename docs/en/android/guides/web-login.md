# Managing a web page's sign-in state

This guide covers how the app manages the sign-in state of pages in a [`WebView`](../api/web-view.md): writing the sign-in cookie before opening the page, reading the cookies a page gets after it signs in by itself, clearing data on sign-out, and storing several accounts separately. It uses [`Session`](../api/session.md) and its [`cookies`](../api/session/cookies.md).

## Recommended approach

- **Write the sign-in state before opening the page.** After the app finishes signing in itself, first use [`cookies.set()`](../api/session/cookies-set.md) to write the token as a cookie, then load the page. The page's first request carries it, so the page doesn't first show a signed-out version. When writing, add `httpOnly: true` so scripts in the page can't read the token.
- **Give `expirationDate` when writing a cookie.** Without it the cookie has no expiration time; to have it still there after the app restarts, give an expiration time.
- **On sign-out, clear the whole partition, then reload the pages that are still open.** Deleting only the sign-in cookie isn't enough: the page may have stored the user's data in `localStorage`.
- **When signing in to several accounts at once, use one `persist:` partition per account.** Put the account's identifier in the partition name, for example `'persist:user-42'`. Each account's cookies are independent, and signing out of one account clears only its own partition.
- **Always give `url` when reading cookies.** The system reads cookies by address: what it reads are the cookies a request sent to that address would carry.

## Writing the sign-in state before opening the page

Starting from a blank app: first write a cookie, then open the page, and the page's requests carry it.

```js
application.addEventListener('activitycreate', async (e) => {
  const web = new WebView();
  e.activity.contentView = web;

  // 1. Before opening the page, write the sign-in state as a cookie
  const cookies = session.defaultSession.cookies;
  await cookies.set({
    url: 'https://my.app/',
    name: 'token',
    value: 'abc123',
    secure: true,
    httpOnly: true,
    expirationDate: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
  });

  // 2. Then load the page. Its first request carries this cookie
  await web.webContents.loadURL('https://my.app/');

  // 3. Read which cookies this site has now
  const list = await cookies.get({ url: 'https://my.app/' });
  console.log(list.map((c) => c.name + '=' + c.value).join('; '));
});
```

**Effect**

- The `https://my.app/` page is displayed, and the request that loads it carries `token=abc123`.
- The console logs `token=abc123`, followed by any cookies the server also wrote.
- This cookie has `httpOnly` set, so a script in the page reading `document.cookie` can't see it; cookies without `httpOnly` can be read by the page.
- With an expiration time set (7 days later), it is still there after the app restarts.

The examples below are independent of each other and don't reuse the variables here.

## Reading the cookies after a page signs in

After the page signs in by itself, the app side can read the cookies the server wrote and the ones the page's scripts wrote, including `httpOnly` ones.

```js
const found = await session.defaultSession.cookies.get({
  url: 'https://my.app/',
  name: 'sid',
});
const sid = found[0];
if (sid !== undefined) console.log('The page is signed in', sid.value);
```

**Effect**

- If the page has signed in, the console logs that cookie's value.
- When there is no such cookie, `found` is an empty array, with no error.
- The value you read comes from the page and the server; treat it as untrusted input.

The app isn't notified when a cookie changes. To know right after the page signs in, read once when the page navigates:

```js
/** @param {WebContents} contents */
function watchLogin(contents) {
  contents.addEventListener('did-navigate', async () => {
    const found = await contents.session.cookies.get({ url: 'https://my.app/', name: 'sid' });
    console.log(found.length > 0 ? 'Signed in' : 'Signed out');
  });
}
```

**Effect**: Each time the page switches to a new document (for example, going to the home page after the sign-in form is submitted), the console logs whether it is signed in now.

## Signing out

Clear the whole partition the page is in, then reload it:

```js
/** @param {WebContents} contents */
async function logout(contents) {
  await contents.session.clearStorageData();
  contents.reload();
}
```

**Effect**

- All the data in the partition this page is in is cleared: cookies, the cache, and data the page stores such as `localStorage` and IndexedDB. When the Promise fulfills, clearing is already done, and reading `localStorage` in an open page immediately finds nothing.
- The page reloads, and this request carries no cookies. What is displayed after the reload depends on the site.

After clearing, content already on screen doesn't disappear by itself, so reload or destroy that page.

To clear only cookies and keep the data the page stored:

```js
await session.defaultSession.clearStorageData({ storages: ['cookies'] });
```

**Effect**: All cookies in this partition are gone, and `localStorage` is still there.

To clear only one site's cookies:

```js
await session.defaultSession.clearStorageData({ origin: 'https://shop.my.app', storages: ['cookies'] });
```

**Effect**

- The cookies a request sent to `shop.my.app` would carry are cleared, including those written on the parent domain (with `domain` `.my.app`). Other sites' cookies are untouched.
- Only the hostname counts; the protocol and port have no effect: those under both `https://` and `http://` are cleared.

To delete just one cookie:

```js
await session.defaultSession.cookies.remove('https://my.app/', 'token');
```

**Effect**: The cookie named `token` under this address is gone. When there was no such cookie to begin with, nothing happens and there is no error.

For the range each way of clearing data covers, see [`clearStorageData()`](../api/session/clearstoragedata.md).

## Storing several accounts separately

The argument of [`session.fromPartition()`](../api/session/frompartition.md) is written the same way as the `WebView`'s `webPreferences.partition`, and the same name means the same data.

```js
const work = session.fromPartition('persist:work');
await work.cookies.set({ url: 'https://my.app/', name: 'token', value: 'work-token' });

const workWeb = new WebView({ webPreferences: { partition: 'persist:work' } });
console.log(workWeb.webContents.session === work);

const elsewhere = await session.defaultSession.cookies.get({ url: 'https://my.app/', name: 'token' });
console.log(elsewhere.some((c) => c.value === 'work-token'));
```

**Effect**

- First it logs `true`: the same partition is always the same `Session` object.
- Then it logs `false`: the default partition doesn't have the `work` partition's cookie. Pages in the default partition and in other partitions can't see it either.
- After the page is put in an activity and loads `https://my.app/`, the page's requests carry `work-token`.
- When signing out of this account, clear only the `work` partition; other accounts are unaffected.

A partition name must start with `persist:`; one that doesn't throws `NotSupportedError`. Named partitions require the phone's Android System WebView to support multiple partitions; see [WebView versions on phones](../api/session.md#the-webview-version-on-the-phone).

## A page's cookies and `fetch` are separate

Cookies in a partition belong only to pages. [`fetch`](../api/fetch.md) doesn't carry the cookies here when it sends requests, and cookies the server writes in a `fetch` response aren't stored here. When the app calls an API with `fetch` itself, put the token in the request headers yourself:

```js
const token = 'abc123';
const response = await fetch('https://my.app/api/me', {
  headers: { Authorization: 'Bearer ' + token },
});
console.log(response.status);
```

**Effect**: The request carries the `Authorization` header, and the console logs the status code the server returned.

## See also

- [`Session`](../api/session.md): partitions, clearing data, WebView versions on phones
- [`cookies`](../api/session/cookies.md): reading, writing, and deleting cookies, and the fields of a cookie
- [`WebView`](../api/web-view.md): specifying the partition with `partition` when creating a page
- [Displaying web pages](web-pages.md)
