// Media picker (`activity.pickVisualMedia`), camera capture (`activity.takePicture`),
// ContentResolver write / persistable permissions, and `MediaStore` constants.

type PickVisualMediaType = 'imageAndVideo' | 'imageOnly' | 'videoOnly';

type PickVisualMediaTab = 'photos' | 'albums';

interface PickVisualMediaOptions {
  mediaType?: PickVisualMediaType;
  mimeType?: string | null;
  maxItems?: number;
  isOrderedSelection?: boolean;
  defaultTab?: PickVisualMediaTab;
  /** 32-bit ARGB accent color integer (e.g. `Color.RED`); `null` (default) uses system color. */
  accentColor?: number | null;
}

interface TakePictureOptions {
  /** Optional absolute path inside shareable app directories; creates temp `.jpg` in cache when omitted. */
  path?: string | null;
}

interface Activity {
  pickVisualMedia(options?: PickVisualMediaOptions): Promise<string[]>;
  takePicture(options?: TakePictureOptions): Promise<string | null>;
}

type ContentValues = Record<string, string | number | boolean | null | Uint8Array | undefined>;

interface UriPermission {
  readonly uri: string;
  readonly isReadPermission: boolean;
  readonly isWritePermission: boolean;
  readonly persistedTime: number;
}

interface ContentResolver {
  insert(uri: string, values: ContentValues): Promise<string | null>;
  update(uri: string, values: ContentValues): Promise<number>;
  delete(uri: string): Promise<number>;
  write(uri: string, data: Blob | ArrayBuffer | ArrayBufferView, options?: { append?: boolean }): Promise<void>;
  takePersistableUriPermission(uri: string, options?: { read?: boolean; write?: boolean }): void;
  releasePersistableUriPermission(uri: string, options?: { read?: boolean; write?: boolean }): void;
  readonly persistedUriPermissions: readonly UriPermission[];
}

interface MediaStoreCollection {
  readonly EXTERNAL_CONTENT_URI: string;
  getContentUri(volumeName: string): string;
}

interface MediaStoreColumns {
  readonly ALBUM: string;
  readonly ALBUM_ARTIST: string;
  readonly ARTIST: string;
  readonly AUTHOR: string;
  readonly BITRATE: string;
  readonly BUCKET_DISPLAY_NAME: string;
  readonly BUCKET_ID: string;
  readonly CAPTURE_FRAMERATE: string;
  readonly CD_TRACK_NUMBER: string;
  readonly COMPILATION: string;
  readonly COMPOSER: string;
  readonly DATE_ADDED: string;
  readonly DATE_EXPIRES: string;
  readonly DATE_MODIFIED: string;
  readonly DATE_TAKEN: string;
  readonly DISC_NUMBER: string;
  readonly DISPLAY_NAME: string;
  readonly DOCUMENT_ID: string;
  readonly DURATION: string;
  readonly GENERATION_ADDED: string;
  readonly GENERATION_MODIFIED: string;
  readonly GENRE: string;
  readonly HEIGHT: string;
  readonly INFERRED_DATE?: string;
  readonly INSTANCE_ID: string;
  readonly IS_DOWNLOAD: string;
  readonly IS_DRM: string;
  readonly IS_FAVORITE: string;
  readonly IS_PENDING: string;
  readonly IS_TRASHED: string;
  readonly MIME_TYPE: string;
  readonly NUM_TRACKS: string;
  readonly OEM_METADATA?: string;
  readonly ORIENTATION: string;
  readonly ORIGINAL_DOCUMENT_ID: string;
  readonly OWNER_PACKAGE_NAME: string;
  readonly RELATIVE_PATH: string;
  readonly RESOLUTION: string;
  readonly SIZE: string;
  readonly TITLE: string;
  readonly VOLUME_NAME: string;
  readonly WIDTH: string;
  readonly WRITER: string;
  readonly XMP: string;
  readonly YEAR: string;
}

declare class MediaStore {
  private constructor();
  static readonly VOLUME_EXTERNAL: string;
  static readonly VOLUME_EXTERNAL_PRIMARY: string;
  static readonly MediaColumns: MediaStoreColumns;
  static readonly Images: { readonly Media: MediaStoreCollection };
  static readonly Video: { readonly Media: MediaStoreCollection };
  static readonly Audio: { readonly Media: MediaStoreCollection };
  static readonly Downloads: MediaStoreCollection;
  static readonly Files: { getContentUri(volumeName: string): string };
}
