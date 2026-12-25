---
type: reference
native: +[UIListContentConfiguration subtitleCellConfiguration]
---

# `UIListContentConfiguration.subtitleCellConfiguration()` static method

The **`UIListContentConfiguration.subtitleCellConfiguration()`** static method returns an empty content configuration in the "secondary text below the primary text" style.

## Syntax

```
UIListContentConfiguration.subtitleCellConfiguration()
```

### Parameters

None.

### Return value

A new [`UIListContentConfiguration`](../ui-list-content-configuration.md). `text`, `secondaryText`, and `image` are all `null`.

### Exceptions

None.

## Examples

```js
const content = UIListContentConfiguration.subtitleCellConfiguration();
content.text = 'Title';
content.secondaryText = 'Details';
```

**Effect**: produces content in the "secondary text below the primary text" style (per Apple's documentation), which appears once written to a cell's `contentConfiguration`.

## Corresponding iOS API

`+[UIListContentConfiguration subtitleCellConfiguration]`.

## See also

- [`defaultContentConfiguration()`](../ui-collection-view-list-cell/defaultcontentconfiguration.md): the one that matches the list's appearance
