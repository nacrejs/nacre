// Hardware-backed key management and AES-GCM encryption via AndroidKeyStore: application.keyStore.

type KeyStoreSecurityLevel =
  | 'software'
  | 'trustedEnvironment'
  | 'strongBox'
  | 'unknownSecure'
  | 'unknown';

interface KeyStoreGenerateKeyOptions {
  keySize?: 128 | 192 | 256;
  overwrite?: boolean;
}

interface KeyStoreKeyInfo {
  readonly keySize: number;
  readonly isInsideSecureHardware: boolean;
  readonly securityLevel: KeyStoreSecurityLevel | null;
}

interface KeyStoreEncryptOptions {
  aad?: BufferSource;
}

interface KeyStoreEncryptedData {
  readonly iv: Uint8Array;
  readonly ciphertext: Uint8Array;
}

interface KeyStoreDecryptOptions {
  iv: BufferSource;
  aad?: BufferSource;
}

declare class KeyStore {
  private constructor();
  generateKey(alias: string, options?: KeyStoreGenerateKeyOptions): Promise<void>;
  hasKey(alias: string): Promise<boolean>;
  deleteKey(alias: string): Promise<void>;
  aliases(): Promise<string[]>;
  getKeyInfo(alias: string): Promise<KeyStoreKeyInfo | null>;
  encrypt(alias: string, data: BufferSource, options?: KeyStoreEncryptOptions): Promise<KeyStoreEncryptedData>;
  decrypt(alias: string, ciphertext: BufferSource, options: KeyStoreDecryptOptions): Promise<Uint8Array>;
}

interface Application {
  readonly keyStore: KeyStore;
}
