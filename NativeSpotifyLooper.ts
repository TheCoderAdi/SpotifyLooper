import { NativeModules } from 'react-native';

export default NativeModules.SpotifyLooper as {
  setEnabled(value: boolean): void;
  setLoopSeconds(seconds: number): void;
  openNotificationAccessSettings(): void;
  isNotificationAccessGranted(): Promise<boolean>;
  selectCurrentSong(trackId: string): void;
  clearSelectedSong(): void;
  setAdDurationCutoff(seconds: number): void;
  playPauseToggle(): void;
  skipToNext(): void;
  skipToPrevious(): void;
};
