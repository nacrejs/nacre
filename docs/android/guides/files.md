# 读写文件

这一篇讲怎么用 [`application.fileSystem`](../api/file-system.md) 保存和读取文件：选目录、读项目里带的文件、存 JSON、缓存下载的内容、处理出错。每个方法的细节在 [`FileSystem`](../api/file-system.md) 的参考页。

## 两种存储怎么选

| 要保存的数据 | 用哪个 | 原因 |
| --- | --- | --- |
| 用户设置、开关、上次看到哪 | [`application.storage`](../api/shared-preferences.md) | 同步读写，值可以直接是数、布尔、数组、对象 |
| 下载的文件、图片缓存、大量的业务数据、二进制内容 | [`application.fileSystem`](../api/file-system.md) | 按文件保存，读写在后台进行；可以选放进哪个目录 |

## 推荐的做法

- **按「丢了能不能重新得到」选目录。** 能重新下载或重新算出来的放 `cache`，手机存储空间不够时系统可以清掉它们，App 占的空间不会只增不减。不能重新得到的放 `files`；只对这台手机有意义、换手机不该带过去的放 `noBackupFiles`。
- **读 `cache` 里的文件之前先判断它还在不在。** 系统可能已经把它删了。读缓存的代码要有「不在就重新下载」这条路。
- **大量的结构化数据存成一个 JSON 文件，不放进 [`application.storage`](../api/shared-preferences.md)。** `application.storage` 用来放设置，读写在主线程上同步进行。成百上千条记录用 `writeText(path, JSON.stringify(data))` 存成文件。
- **写文件之前先 `makeDirectory()`。** 写文件不会自动建所在的目录。`makeDirectory()` 连同中间各层一起建，目录已经在了也不报错。
- **对同一个文件的操作一个一个 `await`。** 同时发出的几个操作各自在后台进行，完成的先后不固定。

## 第一个例子

下面的代码把一条笔记存进 `files` 目录，再读回来。文件读写不涉及界面，这段代码直接写在 `main.js` 的顶层就能运行。

```js
const fs = application.fileSystem;

async function main() {
  // 1. 拼出目录和文件的路径
  const dir = fs.files + '/notes';
  const path = dir + '/first.txt';

  // 2. 先建目录。已经有了也不报错
  await fs.makeDirectory(dir);

  // 3. 写入文本
  await fs.writeText(path, '你好 Nacre');

  // 4. 读回来
  const text = await fs.readText(path);
  console.log('内容:', text);

  // 5. 查文件信息
  const info = await fs.stat(path);
  console.log('大小:', info.size, '字节');
}

main().catch((err) => {
  console.log('出错:', String(err));
});
```

**结果**

- 控制台输出 `内容: 你好 Nacre`。
- 接着输出 `大小: 12 字节`。两个汉字各占 3 字节，其余 6 个字符各占 1 字节。
- App 的进程结束后再打开，`files/notes/first.txt` 还在。

下面各节的代码都写在一个 `async` 函数里，用到 `fs`。单独试某一节时，先写这一行：

```js
const fs = application.fileSystem;
```

## 选哪个目录

Android 给每个 App 一块自己的存储空间，里面有几个用途固定的目录。`application.fileSystem` 用三个只读属性给出它们的路径：

| 属性 | 放什么 | 系统会不会删 | 是否进入备份 |
| --- | --- | --- | --- |
| [`files`](../api/file-system/files.md) | App 自己的数据、用户创建的内容：数据库、状态文件、笔记 | 不会 | 默认进入 |
| [`noBackupFiles`](../api/file-system/nobackupfiles.md) | 只对这台手机有意义的：这台手机专用的标识、能重新拿到的登录状态 | 不会 | 不进入 |
| [`cache`](../api/file-system/cache.md) | 能重新得到的内容：下载的图片、接口返回的缓存 | 手机存储空间不够时会删 | 不进入 |

「系统会不会删」和「是否进入备份」两列来自 Android 对这几个目录的定义。

`files` 目录已经在了，可以直接往里写。另外两个目录，往里写之前先用 `makeDirectory()` 建一个自己的子目录。

## 用项目里带的文件

项目里 `assets/` 目录的文件打包在安装包里，从第四个属性 [`assets`](../api/file-system/assets.md) 读：项目里的 `assets/config/rates.json` 在 App 里是 `fs.assets + '/config/rates.json'`。

```js
async function loadRates() {
  /** @type {Record<string, number>} */
  const rates = JSON.parse(await fs.readText(fs.assets + '/config/rates.json'));
  console.log(Object.keys(rates).length);
}
```

**结果**：输出 `rates.json` 里有几项。

`assets` 里的文件只能读。要改的话，先用 [`copy()`](../api/file-system/copy.md) 复制到 `files` 再改：

```js
async function copyRatesOnce() {
  const target = fs.files + '/rates.json';
  if (!(await fs.exists(target))) {
    await fs.copy(fs.assets + '/config/rates.json', target);
  }
}
```

**结果**：第一次运行时把文件复制出来，之后改的是 `files/rates.json`，`assets` 里的那份不变。

改了项目的 `assets/` 之后，要重新跑一次 `nacre generate` 再编译，新的文件才进安装包。

## 保存和读取一份 JSON 数据

```js
async function saveOrders() {
  const dataPath = fs.files + '/orders.json';

  await fs.writeText(dataPath, JSON.stringify([{ id: 1, total: 99.5 }]));

  /** @type {{ id: number, total: number }[]} */
  const orders = JSON.parse(await fs.readText(dataPath));
  console.log(orders.length, orders[0]?.total);
}
```

**结果**：输出 `1 99.5`。

## 文件不存在时用默认内容

```js
async function loadSettings() {
  const settingsPath = fs.files + '/settings.json';

  let settingsText = '{}';
  if (await fs.exists(settingsPath)) {
    settingsText = await fs.readText(settingsPath);
  }
  console.log(settingsText);
}
```

**结果**：文件存在时输出它的内容，不存在时输出 `{}`。

各操作遇到不存在的文件或目录时：

| 操作 | 结果 |
| --- | --- |
| 读不存在的文件（`readText()`、`readBytes()`） | `Promise` 被拒绝，`name` 是 `'NotFoundError'` |
| 查不存在的路径（`stat()`） | `Promise` 被拒绝，`name` 是 `'NotFoundError'` |
| 删不存在的路径（`remove()`） | `Promise` 被拒绝，`name` 是 `'NotFoundError'` |
| 往不存在的目录里写文件（`writeText()`、`writeBytes()`） | 不会自动建目录。`Promise` 被拒绝，`name` 是 `'NotFoundError'` |
| 列不存在的目录（`readDirectory()`） | `Promise` 被拒绝，`name` 是 `'NotFoundError'` |
| 判断在不在（`exists()`） | 得到 `false`，不拒绝 |

## 把下载的图片存进缓存目录

[`fetch()`](../api/fetch.md) 取回的内容用 `blob()` 读成 `Blob`，直接交给 [`writeBytes()`](../api/file-system/writebytes.md)。

```js
async function cacheAvatar() {
  const cacheDir = fs.cache + '/images';
  const imagePath = cacheDir + '/avatar.png';

  if (!(await fs.exists(imagePath))) {
    const response = await fetch('https://example.com/avatar.png');
    if (!response.ok) throw new Error('下载失败: ' + response.status);
    const blob = await response.blob();
    await fs.makeDirectory(cacheDir);
    await fs.writeBytes(imagePath, blob);
  }
  const imageInfo = await fs.stat(imagePath);
  console.log('缓存的图片:', imageInfo.size, '字节');
}
```

**结果**：第一次运行时下载图片并保存，之后文件已经在，不再下载。两种情况都输出图片的字节数。系统清掉缓存目录之后，下一次运行会重新下载。

把网址换成你自己的图片地址。

## 写入和读取二进制数据

`writeBytes()` 的第二个参数是 [`Blob`](../api/blob.md)。手里是 `Uint8Array` 或 `ArrayBuffer` 时，先用 `new Blob([...])` 包一层。`readBytes()` 得到 `ArrayBuffer`。

```js
async function roundTripBytes() {
  const binPath = fs.cache + '/bytes.bin';
  await fs.writeBytes(binPath, new Blob([new Uint8Array([0, 1, 2, 253, 254, 255])]));

  const bytes = new Uint8Array(await fs.readBytes(binPath));
  console.log(bytes.length, bytes.join(','));
}
```

**结果**：输出 `6 0,1,2,253,254,255`。

## 在文件末尾加内容

写入是整个替换，没有追加写入。先读出来，拼好，再整个写回去。

```js
async function appendLine() {
  const logPath = fs.files + '/log.txt';
  const old = (await fs.exists(logPath)) ? await fs.readText(logPath) : '';
  await fs.writeText(logPath, old + '新的一行\n');
}
```

**结果**：每调用一次，`log.txt` 末尾多一行 `新的一行`。

文件越大，每次读出、写回的内容越多。一直在变长的日志这类数据，按天或按条数分成多个文件。

## 列出目录里的内容

```js
async function listDemo() {
  const listDir = fs.files + '/list-demo';
  await fs.makeDirectory(listDir + '/sub');
  await fs.writeText(listDir + '/a.txt', 'a');

  const names = await fs.readDirectory(listDir);
  console.log(names.slice().sort().join(','));
}
```

**结果**：第一次运行时输出 `a.txt,sub`。

得到的是名字，不是完整路径；只列这一层；顺序不固定，需要固定的顺序时自己排序。要分清哪个是目录，对每一项调 [`stat()`](../api/file-system/stat.md) 看 `isDirectory`。

## 复制、移动、删除

```js
async function copyMoveRemove() {
  const src = fs.files + '/src.txt';
  await fs.writeText(src, '内容');

  await fs.copy(src, fs.files + '/copy.txt');
  await fs.move(fs.files + '/copy.txt', fs.files + '/moved.txt');
  console.log(await fs.exists(fs.files + '/copy.txt'));

  await fs.remove(src);
  await fs.remove(fs.files + '/moved.txt');
}
```

**结果**：第一次运行时输出 `false`。`copy.txt` 移走之后原来的位置没有文件了。最后两个文件都删掉了。

- `copy()` 和 `move()` 不覆盖：目标位置已经有东西时被拒绝，`name` 是 `'InvalidModificationError'`。所以上面的代码第二次运行时，`moved.txt` 还在的话，`move()` 被拒绝。要替换，先 `remove()` 掉目标。
- `copy()`、`remove()` 的参数是目录时，连同里面的全部内容一起复制、删除。

## 按错误类别分别处理

```js
async function readMaybe() {
  try {
    await fs.readText(fs.files + '/可能没有.txt');
  } catch (err) {
    const e = /** @type {FileSystemError} */ (err);
    if (e.name === 'NotFoundError') {
      console.log('文件不存在');
    } else {
      console.log('其他错误:', e.name, e.cause.name, e.cause.message);
    }
  }
}
```

**结果**：文件不存在时输出 `文件不存在`。别的错误输出类别、Java 异常的类名和说明。

`name` 的全部取值见[出错时得到什么](../api/file-system.md#出错时得到什么)。判断用 `name`，不用 `message`：`message` 是给人看的说明，里面带着路径。

## 参见

- [`FileSystem`](../api/file-system.md)：全部属性和方法
- [保存用户设置](save-settings.md)：设置和少量状态放 `application.storage`
- [`fetch()`](../api/fetch.md)：下载内容
