// Android Biometric authentication declarations.

type BiometricAuthenticator =
  | 'biometricStrong'
  | 'biometricWeak'
  | 'deviceCredential'
  | 'identityCheck';

type BiometricCanAuthenticateResult =
  | 'success'
  | 'errorHwUnavailable'
  | 'errorNoneEnrolled'
  | 'errorNoHardware'
  | 'errorSecurityUpdateRequired'
  | 'errorIdentityCheckNotActive'
  | 'errorNotEnabledForApps'
  | 'errorUnknown';

type BiometricHelpCode =
  | 'acquiredGood'
  | 'acquiredPartial'
  | 'acquiredInsufficient'
  | 'acquiredImagerDirty'
  | 'acquiredTooSlow'
  | 'acquiredTooFast'
  | 'acquiredVendor';

interface BiometricStrings {
  readonly buttonLabel: string | null;
  readonly promptMessage: string | null;
  readonly settingName: string | null;
}

interface BiometricAuthenticateOptions {
  title: string;
  subtitle?: string | null;
  description?: string | null;
  negativeButtonText?: string | null;
  confirmationRequired?: boolean;
  allowedAuthenticators?: BiometricAuthenticator[];
  activity?: Activity | null;
  signal?: AbortSignal | null;
}

interface BiometricAuthResult {
  readonly authenticationType: 'biometric' | 'deviceCredential';
}

interface BiometricAuthHelpEventInit extends EventInit {
  helpCode?: BiometricHelpCode;
  helpString?: string;
}

declare class BiometricAuthHelpEvent extends Event {
  constructor(type: string, init?: BiometricAuthHelpEventInit);
  readonly helpCode: BiometricHelpCode;
  readonly helpString: string;
}

interface BiometricManagerEventMap {
  'authhelp': BiometricAuthHelpEvent;
}

declare class BiometricManager extends EventTarget {
  private constructor();
  canAuthenticate(authenticators: BiometricAuthenticator[]): BiometricCanAuthenticateResult;
  getStrings(authenticators: BiometricAuthenticator[]): BiometricStrings;
  getLastAuthenticationTime(authenticators: BiometricAuthenticator[]): number | null;
  authenticate(options: BiometricAuthenticateOptions, signal?: AbortSignal | null): Promise<BiometricAuthResult>;
  cancelAuthentication(token: number): void;

  addEventListener<K extends keyof BiometricManagerEventMap>(
    type: K,
    callback: ((event: BiometricManagerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof BiometricManagerEventMap>(
    type: K,
    callback: ((event: BiometricManagerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}
