// File reading and writing: application.fileSystem, of class FileSystem.

interface FileStat {
  readonly size: number;
  readonly isDirectory: boolean;
  readonly modified: number | null;
}

interface FileSystemError extends DOMException {
  readonly name: 'NotFoundError' | 'NotAllowedError' | 'InvalidModificationError'
      | 'QuotaExceededError' | 'NoModificationAllowedError' | 'TypeMismatchError'
      | 'OperationError';
  readonly cause: Error;
}

declare class FileSystem {
  private constructor();
  readonly files: string;
  readonly noBackupFiles: string;
  readonly cache: string;
  readonly assets: string;

  readText(path: string): Promise<string>;
  readBytes(path: string): Promise<ArrayBuffer>;
  writeText(path: string, text: string): Promise<void>;
  writeBytes(path: string, blob: Blob): Promise<void>;
  exists(path: string): Promise<boolean>;
  stat(path: string): Promise<FileStat>;
  makeDirectory(path: string): Promise<void>;
  readDirectory(path: string): Promise<string[]>;
  remove(path: string): Promise<void>;
  move(from: string, to: string): Promise<void>;
  copy(from: string, to: string): Promise<void>;
}

interface Application {
  readonly fileSystem: FileSystem;
}
