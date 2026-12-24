---
type: reference
native: UIButton.role
---

# `UIButton`: `role` property

The **`role`** property represents the button's purpose. The system adjusts appearance where supported (such as configuration-based buttons or menu actions).

## Value

A string, one of these four:

| Value | Meaning |
| --- | --- |
| `'normal'` | An ordinary button |
| `'primary'` | The most important action in the current interface |
| `'cancel'` | A cancel action |
| `'destructive'` | An irreversible action such as deleting. Note: measured in the simulator on a classic `UIButton.buttonWithType('system')` button, the title still renders in blue rather than turning red |

- Readable and writable.
- Defaults to `'normal'`.

### Invalid values

Writing a value not in the table doesn't throw: a warning listing all valid values is printed to the console, and `role` keeps its previous value.

## Examples

```js
const remove = UIButton.buttonWithType('system');
remove.setTitle('Delete', { forState: ['normal'] });
remove.role = 'destructive';
```

**Effect**: `role` reads back as `'destructive'`; on a classic `buttonWithType('system')` button, "Delete" still displays in blue.

## Corresponding iOS API

`UIButton.role`. `UIButtonRoleDestructive` is written as `'destructive'`, and likewise for the rest.

## See also

- [Enums](../enums.md): why an invalid property write warns instead of throwing
