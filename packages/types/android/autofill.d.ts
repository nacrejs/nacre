// Type definitions for Autofill: View.autofillHints, View.importantForAutofill, Activity.autofillManager.

type AutofillHint =
  | 'username'
  | 'password'
  | 'emailAddress'
  | 'name'
  | 'phone'
  | 'postalAddress'
  | 'postalCode'
  | 'creditCardNumber'
  | 'creditCardSecurityCode'
  | 'creditCardExpirationDate'
  | 'creditCardExpirationDay'
  | 'creditCardExpirationMonth'
  | 'creditCardExpirationYear'
  | (string & {});

type ImportantForAutofill = 'auto' | 'yes' | 'no' | 'yesExcludeDescendants' | 'noExcludeDescendants';

interface View {
  autofillHints: readonly AutofillHint[];
  importantForAutofill: ImportantForAutofill;
}

declare class AutofillManager {
  private constructor();
  readonly isEnabled: boolean;
  readonly hasEnabledAutofillServices: boolean;
  readonly isAutofillSupported: boolean;
  commit(): void;
  cancel(): void;
  requestAutofill(view: View): void;
}

interface Activity {
  readonly autofillManager: AutofillManager;
}
