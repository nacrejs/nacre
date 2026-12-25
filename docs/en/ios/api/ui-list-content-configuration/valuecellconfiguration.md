---
type: reference
native: +[UIListContentConfiguration valueCellConfiguration]
---

# `UIListContentConfiguration.valueCellConfiguration()` static method

The **`UIListContentConfiguration.valueCellConfiguration()`** static method returns an empty content configuration in the "primary text on the left, secondary text on the right" style.

## Syntax

```
UIListContentConfiguration.valueCellConfiguration()
```

### Parameters

None.

### Return value

A new [`UIListContentConfiguration`](../ui-list-content-configuration.md). `text`, `secondaryText`, and `image` are all `null`.

### Exceptions

None.

## Examples

```js
const content = UIListContentConfiguration.valueCellConfiguration();
content.text = 'Title';
content.secondaryText = 'Details';
```

**Effect**: produces content in the "primary text on the left, secondary text on the right" style (per Apple's documentation), which appears once written to a cell's `contentConfiguration`.

## Corresponding iOS API

`+[UIListContentConfiguration valueCellConfiguration]`.

## See also

- [`defaultContentConfiguration()`](../ui-collection-view-list-cell/defaultcontentconfiguration.md): the one that matches the list's appearance
