---
type: reference
native: android.view.ViewConfiguration
status: partial
---

# `ViewConfiguration`

**`ViewConfiguration`** 表示系统判断触摸手势用的阈值：手指移动多远算拖动、松手多快算快速滑动、按住多久算长按、两下隔多久还算双击。

[`GestureDetector`](gesture-detector.md) 和 [`ScaleGestureDetector`](scale-gesture-detector.md) 按它们所在页面的这些阈值判断手势。App 自己用触摸事件判断手势时，读这里的值，判断的标准就和识别器一致。

距离和速度跟屏幕密度有关，所以是每个页面一份：从 [`activity.viewConfiguration`](activity/viewconfiguration.md) 读，单位是 [dp](units.md) 和 dp/秒。时限和屏幕无关，是类上的静态属性，单位是毫秒。

**继承关系**：`ViewConfiguration` 不继承别的类。

## 构造函数

不能用 `new` 创建，`new ViewConfiguration()` 抛 `TypeError: Illegal constructor: use activity.viewConfiguration`。每次读 [`activity.viewConfiguration`](activity/viewconfiguration.md) 得到一份新的、冻结的快照。

## 静态属性

时限，单位是毫秒。都是只读的，每次读都问系统。

| 属性 | 说明 |
| --- | --- |
| [`ViewConfiguration.tapTimeout`](view-configuration/taptimeout.md) <small>只读</small> | 手指按着超过这么久，就不算轻点，算按住 |
| [`ViewConfiguration.doubleTapTimeout`](view-configuration/doubletaptimeout.md) <small>只读</small> | 两下之间最多隔多久还算双击 |
| [`ViewConfiguration.longPressTimeout`](view-configuration/longpresstimeout.md) <small>只读</small> | 按住多久算长按 |
| [`ViewConfiguration.jumpTapTimeout`](view-configuration/jumptaptimeout.md) <small>只读</small> | 区分跳点和轻点要等多久 |
| [`ViewConfiguration.pressedStateDuration`](view-configuration/pressedstateduration.md) <small>只读</small> | 轻点之后按下态显示多久 |

## 实例属性

都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`touchSlop`](view-configuration/touchslop.md) <small>只读</small> | 手指移动多远算拖动，dp |
| [`doubleTapSlop`](view-configuration/doubletapslop.md) <small>只读</small> | 两下相距多远以内还算双击，dp |
| [`pagingTouchSlop`](view-configuration/pagingtouchslop.md) <small>只读</small> | 手指移动多远算翻页，dp |
| [`windowTouchSlop`](view-configuration/windowtouchslop.md) <small>只读</small> | 触摸在窗口外多远才算在窗口外，dp |
| [`hoverSlop`](view-configuration/hoverslop.md) <small>只读</small> | 悬停的指针移动多远算移动，dp |
| [`minimumScalingSpan`](view-configuration/minimumscalingspan.md) <small>只读</small> | 两根手指至少相距多远才开始缩放，dp |
| [`minimumFlingVelocity`](view-configuration/minimumflingvelocity.md) <small>只读</small> | 松手时至少多快才算快速滑动，dp/秒 |
| [`maximumFlingVelocity`](view-configuration/maximumflingvelocity.md) <small>只读</small> | 快速滑动的速度最大多少，dp/秒 |
| [`ambiguousGestureMultiplier`](view-configuration/ambiguousgesturemultiplier.md) <small>只读</small> | 手势意图不明确时阈值要乘的倍数 |

## 值会不会变

- 快照读出来之后不会变。用户改了显示大小、页面的密度变了，再读一次 `activity.viewConfiguration`，得到按新密度换算的值。
- 时限每次读都问系统。长按的时限用户可以在系统的无障碍设置里改。
- 这些值变了时没有事件。用的时候再读，不要在启动时读一次一直存着。

## 示例

### 读几个常用的阈值

从空白 App 开始。

```js
application.addEventListener('activitycreate', (e) => {
  const config = e.activity.viewConfiguration;
  console.log(config.touchSlop, config.minimumFlingVelocity.toFixed(1), ViewConfiguration.longPressTimeout);
});
```

**结果**：在 Pixel 6（Android 17）上输出 `8 49.9 400`：手指移动超过 8 dp 算拖动，松手时快于约 50 dp/秒算快速滑动，按住 400 毫秒算长按。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `ViewConfiguration.get(context)` | `activity.viewConfiguration` |
| `config.getScaledTouchSlop()` | `config.touchSlop`（dp，不是像素） |
| `config.getScaledMinimumFlingVelocity()` | `config.minimumFlingVelocity`（dp/秒） |
| `ViewConfiguration.getTapTimeout()` | `ViewConfiguration.tapTimeout` |
| `ViewConfiguration.getLongPressTimeout()` | `ViewConfiguration.longPressTimeout` |

Java 的 `getScaled…()` 去掉了 `getScaled` 前缀，换成了 dp；静态的 `get…Timeout()` 合成了只读属性。

## 参见

- [`activity.viewConfiguration`](activity/viewconfiguration.md)：从哪里读
- [响应触摸和手势](../guides/touch.md#用系统的阈值)
- [`GestureDetector`](gesture-detector.md)：按这些阈值认手势
