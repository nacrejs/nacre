// File reading and writing on macOS (identical capability to FileSystem in Core).

interface FileStat {
  readonly size: number;
  readonly isDirectory: boolean;
  readonly modified: number;
}

interface FileSystemError extends DOMException {
  readonly name: 'NotFoundError' | 'NotAllowedError' | 'InvalidModificationError'
      | 'QuotaExceededError' | 'NoModificationAllowedError' | 'TypeMismatchError'
      | 'OperationError';
  readonly cause?: NSError;
}

declare class FileSystem {
  private constructor();
  readonly documents: string;
  readonly caches: string;
  readonly applicationSupport: string;
  readonly temporary: string;
  readonly assets: string;

  readText(path: string): Promise<string>;
  readBytes(path: string): Promise<ArrayBuffer>;
  writeText(path: string, text: string): Promise<void>;
  writeBytes(path: string, blob: Blob): Promise<void>;
  exists(path: string): Promise<boolean>;
  remove(path: string): Promise<void>;
  makeDirectory(path: string): Promise<void>;
  readDirectory(path: string): Promise<string[]>;
  stat(path: string): Promise<FileStat>;
  move(from: string, to: string): Promise<void>;
  copy(from: string, to: string): Promise<void>;
}
