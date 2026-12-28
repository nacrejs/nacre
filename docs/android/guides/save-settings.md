# 保存用户设置

这一篇讲怎么用 [`application.storage`](../api/shared-preferences.md) 保存用户设置和少量状态：给设置定默认值、存对象和时间、删除、在值变了时更新界面。每个方法的细节在 [`SharedPreferences`](../api/shared-preferences.md) 的参考页。

## 两种存储怎么选

运行时提供两种保存数据的方式，区别在于放什么数据：

| 要保存的数据 | 用哪个 | 原因 |
| --- | --- | --- |
| 用户设置、开关、上次看到哪、启动次数 | [`application.storage`](../api/shared-preferences.md) | 同步读写，值可以直接是数、布尔、数组、对象 |
| 下载的文件、图片缓存、大量的业务数据、二进制内容 | [`application.fileSystem`](../api/file-system.md) | 按文件保存，读写在后台进行；可以放进会被系统清理的缓存目录，也可以放进不会被清理的目录 |

两种都不加密。

## 推荐的做法

- **默认值写在一个对象里，读的时候用 `??` 补上。** 没写过的键 `get()` 返回 `null`，`storage.get('theme') ?? defaults.theme` 就得到默认值。默认值只出现在一个地方。
- **一组总是一起读写的设置存成一个对象。** `set('profile', { name, level })` 一次写入、一次 `change` 事件。互相独立的设置各用一个键，改一个不用读出再写回整个对象。
- **时间存成毫秒时间戳。** `Date` 对象不能存，存 `Date.now()` 得到的数，读出来后用 `new Date(n)` 还原。
- **在 `change` 的监听器里用 `key` 挑出关心的键。** 事件的 `key` 是变了的那个键，清空时是 `null`。

## 第一个例子

下面的代码给设置定默认值，读写一个设置，统计启动次数，并监听存储的变化。存储不涉及界面，这段代码直接写在 `main.js` 的顶层就能运行。

```js
const storage = application.storage;

// 1. 默认值写在一个地方
const defaults = { theme: 'auto', pageSize: 20 };

// 2. 读设置。没写过时用默认值
console.log('主题:', storage.get('theme') ?? defaults.theme);

// 3. 统计启动次数。没有这个键时 get() 返回 null
const before = storage.get('launchCount');
const launches = (typeof before === 'number' ? before : 0) + 1;
storage.set('launchCount', launches);
console.log('第', launches, '次启动');

// 4. 监听变化。key 是变了的那个键
storage.addEventListener('change', (e) => {
  if (e.key === 'theme') {
    console.log('主题变成了:', storage.get('theme'));
  }
});

// 5. 改设置
storage.set('theme', 'dark');
```

**结果**

- 第一次打开 App，控制台依次输出 `主题: auto`、`第 1 次启动`、`主题变成了: dark`。
- 结束进程再打开，输出 `主题: dark`、`第 2 次启动`。写的还是 `'dark'`，值没变，所以不派发 `change`，第三行不输出。

下面各节都用到 `storage`。单独试某一节时，先写这一行：

```js
const storage = application.storage;
```

## 给设置定默认值

把全部默认值放在一个对象里，写一个读设置的函数：

```js
const defaults = { theme: 'auto', pageSize: 20 };

/** @param {'theme' | 'pageSize'} key */
function setting(key) {
  return storage.get(key) ?? defaults[key];
}

console.log(setting('theme'));
storage.set('theme', 'dark');
console.log(setting('theme'));
storage.remove('theme');
console.log(setting('theme'));
```

**结果**：依次输出 `auto`、`dark`、`auto`。删掉写进去的值之后，又读到默认值。

默认值不写进存储，`has('theme')` 只在写过之后才是 `true`。

## 读一个没有的键

[`get()`](../api/shared-preferences/get.md) 读一个没写过的键返回 `null`，不抛异常；[`has()`](../api/shared-preferences/has.md) 返回 `false`。

存进去的 `false`、`0`、`''` 读回来还是它们自己，不是 `null`。所以补默认值用 `??`，不用 `||`：`storage.get('sound') || true` 会把用户关掉的 `false` 也换成 `true`。

## 保存对象和数组

```js
storage.set('recent', ['上衣', '鞋']);
storage.set('profile', { name: '小王', level: 3, tags: ['vip'] });

const profile = /** @type {{ name: string, level: number } | null} */ (storage.get('profile'));
if (profile !== null) {
  console.log(profile.name, profile.level);
}
```

**结果**：输出 `小王 3`。

改读出来的 `profile` 不会保存。要保存修改，把改好的对象再 `set()` 一次。

数组和对象里面不能有 `null`、`Date`、函数这些值，存的时候当场抛错，原来的值不变。完整的规则见[能存哪些值](../api/shared-preferences.md#能存哪些值)。

## 删除一个键

```js
storage.set('draft', '写到一半的内容');
storage.remove('draft');
console.log(storage.get('draft'), storage.has('draft'));
```

**结果**：输出 `null false`。

`storage.set('draft', null)` 的效果相同。删除一个本来就没有的键不报错。

要删一批键，用 [`keys()`](../api/shared-preferences/keys.md) 挑出来再一个个删：

```js
for (const key of storage.keys()) {
  if (key.startsWith('cache.')) storage.remove(key);
}
```

**结果**：以 `cache.` 开头的键都删掉了，别的键不动。[`clear()`](../api/shared-preferences/clear.md) 会删掉全部的键，包括 App 里别的代码写的。

## 保存时间

```js
storage.set('lastSync', Date.now());

const stamp = storage.get('lastSync');
if (typeof stamp === 'number') {
  console.log('上次同步:', new Date(stamp).toISOString());
}
```

**结果**：输出上次同步的时间，比如 `上次同步: 2026-12-05T08:00:00.000Z`。

## 存储变化时更新界面

一个设置在好几处显示时，在 `change` 里统一更新，改设置的代码只管 `set()`：

```js
application.addEventListener('activitycreate', (e) => {
  const label = new TextView(e.activity);
  label.text = '字号：' + (storage.get('fontSize') ?? 16);

  /** @param {SharedPreferencesChangeEvent} ev */
  const onChange = (ev) => {
    if (ev.key === 'fontSize' || ev.key === null) {
      label.text = '字号：' + (storage.get('fontSize') ?? 16);
    }
  };
  storage.addEventListener('change', onChange);

  storage.set('fontSize', 20);
  console.log('set 已返回', label.text);
  e.activity.setContentView(label);
});
```

**结果**：先输出 `set 已返回 字号：16`（原来没存过字号时）。当前这段代码执行完之后监听器执行，`label` 的文字变成 `字号：20`。放进页面后看到的是 `字号：20`。

- `key` 是 `null` 表示存储被 [`clear()`](../api/shared-preferences/clear.md) 清空了，这时所有的键都可能变了。
- 写一个和原来一样的值不派发 `change`。
- 不再需要时用 `storage.removeEventListener('change', onChange)` 去掉，之后的改动不再调用它。

细节见 [`change`](../api/shared-preferences/change-event.md)。

## 参见

- [`SharedPreferences`](../api/shared-preferences.md)：全部方法和事件，能存哪些值，数据保留到什么时候
- [读写文件](files.md)：文件和大块的数据放那里
