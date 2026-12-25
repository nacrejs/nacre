---
type: reference
native: androidx.activity.result.contract.ActivityResultContracts.TakePicture
---

# `Activity`：`takePicture()` 方法

**`takePicture()`** 方法在页面上调起系统的相机应用拍一张照片，把结果写进 App 沙盒里的文件，返回兑现成文件路径或 `null`（取消拍照）的 `Promise`。

默认不需要在 `nacre.config.json` 里声明 `android.permission.CAMERA`：系统允许直接把拍照请求交给系统相机应用。如果项目自己在清单里声明了 `android.permission.CAMERA`，Android 要求先拿到运行时授权才能吊起相机，否则 `takePicture()` 会拒绝为 `NotAllowedError`。

## 语法

```
takePicture()
takePicture(options)
```

### 参数

**`options`** <small>可选</small>

一个对象（传 `null` 或 `undefined` 时取默认值）。

**`options.path`** <small>可选</small>

照片要保存到的沙盒内绝对文件路径（必须以 `/` 开头，且位于 `files`、`cache`、`externalFiles` 或 `externalCache` 目录下；父目录须已存在，且目标不能是目录）。不传或传 `null` / `undefined` 时，由运行时在 `cache` 目录下生成一个临时 `.jpg` 文件。

### 返回值

`Promise<string | null>`：

- 用户拍照并确认：兑现为写入后的文件路径字符串（可直接配合 [`application.fileSystem`](../file-system.md)、[`AImageDecoder`](../a-image-decoder.md) 或 [`share()`](share.md) 使用）。
- 用户按返回或取消拍照：清理本次新建的空占位文件，兑现为 `null`。

下列情况拒绝，错误是 [`DOMException`](../dom-exception.md)：

| `name` | 什么时候 | `message` |
| --- | --- | --- |
| `'NotAllowedError'` | 清单声明了 `android.permission.CAMERA` 但未获运行时授权，或系统拒绝 | `takePicture: …` |
| `'InvalidAccessError'` | `options.path` 位于可访问沙盒目录之外、是目录、或文件不可写 | `takePicture: …` |
| `'NotFoundError'` | `options.path` 的父目录不存在 | `takePicture: …` |
| `'AbortError'` | 用户完成拍照之前页面就销毁了（会清理本次新建的占位文件） | `The activity was destroyed before the user took a picture` |
| `'NotSupportedError'` | 设备上没有可用的系统相机应用 | `takePicture: …` |
| `'OperationError'` | 创建输出文件或启动相机失败 | `takePicture: …` |

### 异常

下面这些在调用时当场抛出，不会打开系统相机：

**`TypeError`**

- 接收者不是有效的 `Activity` 实例：`Failed to execute 'takePicture' on 'Activity': Illegal invocation`
- `options` 不是对象或传了数组：`Failed to execute 'takePicture' on 'Activity': options must be an object, got …`
- `options.path` 不是非空字符串，或不以 `/` 开头：`Failed to execute 'takePicture' on 'Activity': options.path must be …`

**`DOMException`**

- 页面已销毁，`InvalidStateError`：`Failed to execute 'takePicture' on 'Activity': the activity has been destroyed`
- 同一个页面上已有一个拍照流程正在等待用户操作，`InvalidStateError`：`Failed to execute 'takePicture' on 'Activity': a camera capture opened on this activity is still waiting for the user`

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView();
  button.text = '拍一张照片';
  button.textSize = 24;
  button.paddingTop = 80;
  button.paddingStart = 24;
  button.addEventListener('click', async () => {
    const path = await activity.takePicture();
    if (path === null) {
      console.log('已取消拍照');
      return;
    }
    const stat = await application.fileSystem.stat(path);
    console.log('拍好保存于', path, stat.size);
  });
  activity.contentView = button;
});
```

**效果**：点击「拍一张照片」后打开系统相机；取消返回时输出 `已取消拍照` 并自动删除占位文件；确认拍完后输出保存路径和文件字节大小。

## 对应的 Android API

AndroidX 的 `ActivityResultContracts.TakePicture` 配合运行时内置的 `FileProvider` 将沙盒文件路径映射为可写入的 `content://` URI。

## 参见

- [`pickVisualMedia()`](pickvisualmedia.md)：从系统相册选择图片或视频
- [`requestPermissions()`](requestpermissions.md)：在清单声明 `CAMERA` 后申请相机权限
- [`FileSystem`](../file-system.md)：读取拍好的照片文件
