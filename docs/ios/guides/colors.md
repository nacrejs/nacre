# 设置颜色

这一篇讲怎么给视图、文字、图层设颜色：系统/语义 `UIColor`、固定 RGBA、跟随浅色和深色模式，以及读出、比较和清空颜色。详情见 [`UIColor`](../api/ui-color.md)。

## 推荐的做法

从 `0.1.0` 起，颜色属性统一接收和返回 **`UIColor` 对象**（可空属性可写入 `null`），不再解析颜色字符串。把 App 的语义色和品牌色集中定义为 `UIColor` 常量：

```js
const Colors = {
  brand: UIColor.colorWithRed(0.345, { green: 0.337, blue: 0.839, alpha: 1 }),
  danger: UIColor.systemRedColor,
  text: UIColor.labelColor,
  overlay: UIColor.colorWithRed(0, { green: 0, blue: 0, alpha: 0.4 }),
};

const view = new UIView();
view.backgroundColor = Colors.brand;
```

**需要跟随浅色和深色模式的颜色，优先用系统语义色**（`UIColor.labelColor`、`UIColor.systemBackgroundColor` 等），它们会在浅色、深色和「增强对比度」设置下自动切换。若上层框架希望支持 `'#RRGGBB'`、`rgb()` 等字符串写法，可在框架层自行转换为 `UIColor.colorWithRed()`。

## 第一个例子

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const box1 = new UIView();
  box1.frame = new CGRect(40, 100, 120, 80);
  box1.backgroundColor = UIColor.colorWithRed(0.345, { green: 0.337, blue: 0.839, alpha: 1 });
  page.view.addSubview(box1);

  const box2 = new UIView();
  box2.frame = new CGRect(40, 200, 120, 80);
  box2.backgroundColor = UIColor.colorWithRed(1, { green: 0.23, blue: 0.19, alpha: 0.5 });
  page.view.addSubview(box2);

  const box3 = new UIView();
  box3.frame = new CGRect(40, 300, 120, 80);
  box3.backgroundColor = UIColor.labelColor;
  page.view.addSubview(box3);

  console.log(box3.backgroundColor === UIColor.labelColor);
});
```

下面例子用的都是 `backgroundColor`，其他[接受颜色的属性](../api/ui-color.md#接受颜色的属性)写法相同。

## 固定色与透明度

```js
const orange = UIColor.colorWithRed(1, { green: 0.584, blue: 0, alpha: 1 });
const translucentRed = UIColor.colorWithRed(1, { green: 0, blue: 0, alpha: 0.5 });
```

分量范围为 `0–1`。使用全透明时用 `UIColor.clearColor`，或对可空属性赋 `null` 清空颜色。

## 跟随深浅色模式：用语义色

```js
page.view.backgroundColor = UIColor.systemBackgroundColor;
box1.backgroundColor = UIColor.secondarySystemBackgroundColor;
box2.backgroundColor = UIColor.separatorColor;
```

全部 51 个预置静态色见[能用的颜色名](../api/ui-color.md#能用的颜色名)。

## 读出与比较

```js
box1.backgroundColor = UIColor.systemBlueColor;
console.log(box1.backgroundColor === UIColor.systemBlueColor);
```

## 去掉颜色

```js
box1.backgroundColor = null;
console.log(box1.backgroundColor); // null
```

## 让图层的颜色跟随深浅色模式

图层（`view.layer`）上的颜色在写入时解析为当前外观对应的 `CGColor`，切换外观后不会自动更新，需要在视图的 `traitchange` 事件里重新写一次：

```js
box1.layer.borderWidth = 1;
box1.layer.borderColor = UIColor.separatorColor;

box1.addEventListener('traitchange', () => {
  box1.layer.borderColor = UIColor.separatorColor;
});
```

原因见[浅色模式和深色模式](../api/ui-color.md#浅色模式和深色模式)。更多写法见[适配深色模式](dark-mode.md)。

## 参见

- [`UIColor`](../api/ui-color.md)：全部 51 个预置静态色与 `UIColor.colorWithRed()`
- [适配深色模式](dark-mode.md)：读当前外观、强制深浅色、图层颜色跟随外观
- [`UIView`](../api/ui-view.md)：`backgroundColor` 在这里
- [`CALayer`](../api/ca-layer.md)：边框、阴影的颜色
