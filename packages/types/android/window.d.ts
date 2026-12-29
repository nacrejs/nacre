// Activity window settings/controls, screenshot capture detection, and View.keepScreenOn.

type ScreenOrientation =
  | 'unspecified'
  | 'landscape'
  | 'portrait'
  | 'user'
  | 'behind'
  | 'sensor'
  | 'nosensor'
  | 'sensorLandscape'
  | 'sensorPortrait'
  | 'reverseLandscape'
  | 'reversePortrait'
  | 'fullSensor'
  | 'userLandscape'
  | 'userPortrait'
  | 'fullUser'
  | 'locked';

type VolumeControlStream =
  | 'voiceCall'
  | 'system'
  | 'ring'
  | 'music'
  | 'alarm'
  | 'notification'
  | 'dtmf'
  | 'accessibility'
  | 'assistant';

interface MoveTaskToBackOptions {
  nonRoot?: boolean;
}

interface ActivityEventMap {
  'multiwindowmodechange': Event;
  'focus': Event;
  'blur': Event;
  'screenshot': Event;
}

interface Activity {
  requestedOrientation: ScreenOrientation;
  isSecure: boolean;
  get screenBrightness(): number | null;
  set screenBrightness(value: number | null | undefined);
  readonly isInMultiWindowMode: boolean;
  get volumeControlStream(): VolumeControlStream | null;
  set volumeControlStream(value: VolumeControlStream | null | undefined);
  recentsScreenshotEnabled?: boolean;
  reportFullyDrawn(): void;
  finishAndRemoveTask(): void;
  moveTaskToBack(options?: MoveTaskToBackOptions | null): boolean;
}

interface View {
  keepScreenOn: boolean;
}
