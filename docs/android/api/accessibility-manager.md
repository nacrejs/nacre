---
type: reference
native: android.view.accessibility.AccessibilityManager
status: partial
---

# `AccessibilityManager`

**`AccessibilityManager`** 表示手机上无障碍服务的状态和用户的无障碍设置：读屏（TalkBack）开没开，有没有别的无障碍服务开着，用户在无障碍设置里要求界面多留一会儿时该留多久，读屏焦点框的样子，用户有没有要求口述影像、打开高对比度文字。整个 App 只有一个，从 [`application.accessibilityManager`](application/accessibilitymanager.md) 拿到。

无障碍服务是系统里帮用户操作手机的程序。读屏是其中最常见的一个：它把屏幕上的内容念出来，给看不清屏幕的用户用。

**继承关系**：`EventTarget` → `AccessibilityManager`

怎么给视图设读屏念的名字和状态，见指南[让读屏念对你的界面](../guides/accessibility.md)。

## 构造函数

不能用 `new` 创建。`new AccessibilityManager()` 抛 `TypeError`。用 [`application.accessibilityManager`](application/accessibilitymanager.md)，每次读到的是同一个对象。

## 实例属性

无障碍服务开没开：

| 属性 | 说明 |
| --- | --- |
| [`isEnabled`](accessibility-manager/isenabled.md) <small>只读</small> | 有没有任何一个无障碍服务开着 |
| [`isTouchExplorationEnabled`](accessibility-manager/istouchexplorationenabled.md) <small>只读</small> | 「触摸浏览」开没开：读屏开着时是 `true` |

用户的无障碍设置。较新的 Android 才有的属性，更老的系统上没有（`'x' in manager` 是 `false`）：

| 属性 | 说明 |
| --- | --- |
| [`accessibilityFocusColor`](accessibility-manager/accessibilityfocuscolor.md) <small>只读</small> | 读屏焦点框的颜色。Android 12 起 |
| [`accessibilityFocusStrokeWidth`](accessibility-manager/accessibilityfocusstrokewidth.md) <small>只读</small> | 读屏焦点框的线有多粗，dp。Android 12 起 |
| [`isAudioDescriptionRequested`](accessibility-manager/isaudiodescriptionrequested.md) <small>只读</small> | 用户有没有要求视频默认带口述影像。Android 13 起 |
| [`isHighContrastTextEnabled`](accessibility-manager/ishighcontrasttextenabled.md) <small>只读</small> | 用户有没有打开高对比度文字。Android 16 起 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`getRecommendedTimeoutMillis()`](accessibility-manager/getrecommendedtimeoutmillis.md) | 一块会自己消失的界面该留多久 |
| [`interrupt()`](accessibility-manager/interrupt.md) | 打断读屏正在念的内容 |

## 事件

| 事件 | 什么时候派发 |
| --- | --- |
| [`enabledchange`](accessibility-manager/enabledchange-event.md) | `isEnabled` 变了 |
| [`touchexplorationenabledchange`](accessibility-manager/touchexplorationenabledchange-event.md) | `isTouchExplorationEnabled` 变了 |
| [`audiodescriptionrequestedchange`](accessibility-manager/audiodescriptionrequestedchange-event.md) | `isAudioDescriptionRequested` 变了。Android 13 起 |
| [`highcontrasttextenabledchange`](accessibility-manager/highcontrasttextenabledchange-event.md) | `isHighContrastTextEnabled` 变了。Android 16 起 |

读屏焦点框的颜色和粗细变了时没有事件：系统不通知。

## 判断读屏开没开

判断读屏开没开，看 `isTouchExplorationEnabled`，不看 `isEnabled`。`isEnabled` 在密码管理器这类别的无障碍服务开着时也是 `true`，用户不一定在用读屏。

## 示例

### 读屏开着时停掉自动轮播

从空白 App 开始，读屏开着时停掉每 3 秒自动换一张的轮播，读屏关掉后再恢复。

```js
const manager = application.accessibilityManager;
let timer = 0;

function startCarousel() {
  if (timer !== 0) return;
  timer = setInterval(() => {
    console.log('换下一张');
  }, 3000);
}

function stopCarousel() {
  clearInterval(timer);
  timer = 0;
}

function update() {
  if (manager.isTouchExplorationEnabled) stopCarousel();
  else startCarousel();
}

update();
manager.addEventListener('touchexplorationenabledchange', update);
```

**效果**

- 读屏没开时，控制台每 3 秒输出一次 `换下一张`。
- 打开读屏后不再输出；关掉读屏后又开始输出。

开关 TalkBack 等读屏功能时，`isTouchExplorationEnabled` 会随之变化，相应事件也会派发。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(AccessibilityManager.class)` | `application.accessibilityManager` |
| `am.isEnabled()` | `am.isEnabled` |
| `am.isTouchExplorationEnabled()` | `am.isTouchExplorationEnabled` |
| `am.addAccessibilityStateChangeListener(l)` | `am.addEventListener('enabledchange', …)` |
| `am.addTouchExplorationStateChangeListener(l)` | `am.addEventListener('touchexplorationenabledchange', …)` |
| `am.getRecommendedTimeoutMillis(3000, FLAG_CONTENT_TEXT \| FLAG_CONTENT_CONTROLS)` | `am.getRecommendedTimeoutMillis(3000, ['text', 'controls'])` |
| `am.interrupt()` | `am.interrupt()` |
| `am.getAccessibilityFocusColor()` | `am.accessibilityFocusColor`（颜色字符串） |
| `am.getAccessibilityFocusStrokeWidth()` | `am.accessibilityFocusStrokeWidth`（dp） |
| `am.isAudioDescriptionRequested()` | `am.isAudioDescriptionRequested` |
| `am.addAudioDescriptionRequestedChangeListener(executor, l)` | `am.addEventListener('audiodescriptionrequestedchange', …)` |
| `am.isHighContrastTextEnabled()` | `am.isHighContrastTextEnabled` |
| `am.addHighContrastTextStateChangeListener(executor, l)` | `am.addEventListener('highcontrasttextenabledchange', …)` |

## 参见

- [让读屏念对你的界面](../guides/accessibility.md)
- [`Application`](application.md)：`accessibilityManager` 挂在它上面
