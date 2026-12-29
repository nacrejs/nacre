// Type definitions for ContentResolver, View ReceiveContent (Android 12+), and Activity Share.

type ReceiveContentSource =
  | 'app'
  | 'clipboard'
  | 'inputMethod'
  | 'dragAndDrop'
  | 'autofill'
  | 'processText';

interface ReceiveContentEventInit extends EventInit {
  clip: ClipData;
  source?: ReceiveContentSource;
  isPlainTextRequested?: boolean;
  linkUri?: string | null;
  remaining?: ClipData | null;
}

declare class ReceiveContentEvent extends Event {
  constructor(type: string, init: ReceiveContentEventInit);
  readonly clip: ClipData;
  readonly source: ReceiveContentSource;
  readonly isPlainTextRequested: boolean;
  readonly linkUri: string | null;
  remaining: ClipData | null;
}

interface ViewEventMap {
  'receivecontent': ReceiveContentEvent;
}

interface View {
  receiveContentMimeTypes?: readonly string[];
  performReceiveContent?(options: {
    clip: ClipData;
    source?: ReceiveContentSource;
    isPlainTextRequested?: boolean;
    linkUri?: string | null;
  }): ClipData | null;
}

declare class ContentResolver {
  private constructor();
  getType(uri: string): string | null;
  read(uri: string): Promise<Blob>;
}

interface Application {
  readonly contentResolver: ContentResolver;
}

interface ShareFile {
  path: string;
  mimeType?: string;
  name?: string;
}

interface ShareOptions {
  text?: string;
  url?: string;
  title?: string;
  subject?: string;
  chooserTitle?: string;
  files?: readonly (string | ShareFile)[];
}

interface ShareResult {
  readonly completed: boolean;
  readonly target: string | null;
}

interface Activity {
  canShare(options: ShareOptions): boolean;
  share(options: ShareOptions): Promise<ShareResult>;
}
