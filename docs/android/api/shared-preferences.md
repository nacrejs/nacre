---
type: reference
native: android.content.SharedPreferences
status: partial
---

# `SharedPreferences`

**`SharedPreferences`** 表示 App 的本地存储：一组键值对，键是字符串，值是字符串、数、布尔、数组或普通对象。值保存在手机上，App 的进程结束后再启动还能读到。它用来保存用户设置和少量状态，比如主题、上次打开的页面、启动次数。

App 里只有一个 `SharedPreferences`，从 [`application.storage`](application/storage.md) 拿到。它不依赖页面，`main.js` 的顶层就能用。

读和写都是同步的：[`get()`](shared-preferences/get.md) 直接返回值，[`set()`](shared-preferences/set.md) 返回时新值已经生效，紧接着读就能读到。写进手机的存储由系统在后台完成，代码不用等。

文件和大块的数据放在 [`application.fileSystem`](file-system.md)。怎么选、怎么用，见指南[保存用户设置](../guides/save-settings.md)。

**继承关系**：`EventTarget` → `SharedPreferences`

## 构造函数

不能用 `new` 创建：`new SharedPreferences()` 抛 `TypeError`，信息是 `Illegal constructor: SharedPreferences is created by the system, not by new`。唯一的实例从 [`application.storage`](application/storage.md) 拿到。

## 实例方法

`get()`、`set()`、`remove()`、`has()` 的第一个参数 `key` 必须是字符串。传别的类型时抛 `TypeError`，信息是 `<方法名>: key must be a string`，比如 `get: key must be a string`。

| 方法 | 说明 |
| --- | --- |
| [`get()`](shared-preferences/get.md) | 读一个键，返回存进去的值；没有这个键时返回 `null` |
| [`set()`](shared-preferences/set.md) | 写一个键；值是 `null` 时删除这个键 |
| [`remove()`](shared-preferences/remove.md) | 删除一个键 |
| [`has()`](shared-preferences/has.md) | 有没有这个键 |
| [`keys()`](shared-preferences/keys.md) | 所有的键 |
| [`clear()`](shared-preferences/clear.md) | 删除所有的键 |

监听事件用继承来的 `addEventListener()` 和 `removeEventListener()`。

## 事件

| 事件 | 什么时候派发 |
| --- | --- |
| [`change`](shared-preferences/change-event.md) | 一个键被写入或删除之后，或者全部清空之后。事件对象是 [`SharedPreferencesChangeEvent`](shared-preferences-change-event.md)，`key` 是变了的那个键 |

`SharedPreferences` 会派发的只有 `change`。监听别的名字不报错：它被当成自定义事件，只有自己用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发时才会触发。

## 能存哪些值

| 能存 | 不能存 |
| --- | --- |
| 字符串，不含不成对的代理项 | `undefined`（要删除一个键，存 `null`） |
| 有限的数 | `NaN`、`Infinity`、`-Infinity` |
| 布尔值 | 函数、Symbol、BigInt |
| 数组，元素也是能存的值 | `Date`、`Map`、`Blob`、自己的类的实例、视图这类原生对象 |
| 普通对象，属性值也是能存的值 | 数组或对象里面的 `null`，数组里面的 `undefined` |
| | 自己引用自己的结构 |

对象里值是 `undefined` 的属性当作没有，不写进去：存 `{ a: undefined, b: 1 }` 读回 `{ b: 1 }`。同一个对象在值里出现两次可以存，不算自己引用自己。

存一个不能存的值时，[`set()`](shared-preferences/set.md) 当场抛错，这个键原来的值不变：值是 `undefined` 时抛 `TypeError`，别的情况抛 [`DOMException`](dom-exception.md)，`name` 是 `'DataCloneError'`。每种情况的信息见 [`set()`](shared-preferences/set.md#异常)。

读出来的值和存进去时类型一样：存数读到数，存 `false` 读到 `false`，存对象读到对象，`0.1` 读回来还是 `0.1`。读到的数组和对象是一份新的副本，改它不会改变存着的值，要再调一次 `set()` 才会保存。

值以文本的形式存在 App 自己的数据目录里，不加密。令牌、密码这类要保密的东西不要放在这里。运行时不限制单个值的大小和键的个数。`get()`、`set()` 在 JS 所在的主线程上同步完成，所以大块的数据放进[文件](file-system.md)：文件的读写在后台进行。

## 数据保留到什么时候

| 情况 | 数据还在吗 |
| --- | --- |
| App 退到后台再回来 | 在 |
| App 的进程结束后重新打开 | 在 |
| 覆盖安装 App（不先卸载） | 在 |
| 用户卸载 App | 不在，数据跟着 App 一起删掉 |

## 示例

存储不涉及界面，这段代码直接写在 `main.js` 的顶层就能运行。

```js
const storage = application.storage;

// 统计启动次数。没有这个键时 get() 返回 null
const before = storage.get('launchCount');
const launches = (typeof before === 'number' ? before : 0) + 1;
storage.set('launchCount', launches);
console.log('第', launches, '次启动');

// 没写过的设置用默认值
const theme = storage.get('theme') ?? 'auto';
console.log('主题:', theme);
```

**结果**

- 第一次打开 App，控制台依次输出 `第 1 次启动`、`主题: auto`。
- 结束进程再打开，输出 `第 2 次启动`、`主题: auto`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `context.getSharedPreferences(name, Context.MODE_PRIVATE)` | `application.storage`。只有这一份，不能按名字打开别的 |
| `prefs.getString("k", null)`、`getInt`、`getBoolean` 等 | `storage.get('k')`，返回存进去时的类型；没有时是 `null`，不带默认值参数 |
| `prefs.edit().putString("k", v).apply()` 等 | `storage.set('k', v)`。不分类型，没有 `Editor`，也不用 `apply()` / `commit()` |
| `prefs.edit().remove("k").apply()` | `storage.remove('k')` 或 `storage.set('k', null)` |
| `prefs.contains("k")` | `storage.has('k')` |
| `prefs.getAll().keySet()` | `storage.keys()` |
| `prefs.edit().clear().apply()` | `storage.clear()` |
| `registerOnSharedPreferenceChangeListener(l)` | `storage.addEventListener('change', l)` |

值全部编成 JSON 文本，用 `putString` 存进运行时自己的一个文件（`nacre`），不是 `PreferenceManager.getDefaultSharedPreferences()` 那一份。原生代码写进别的文件的值，这里读不到。

## 参见

- [保存用户设置](../guides/save-settings.md)：两种存储怎么选、默认值、存对象和时间、监听变化
- [`application.storage`](application/storage.md)：从哪里拿到它
- [`FileSystem`](file-system.md)：文件和大块的数据放那里
- [`SharedPreferencesChangeEvent`](shared-preferences-change-event.md)：`change` 事件的事件对象
