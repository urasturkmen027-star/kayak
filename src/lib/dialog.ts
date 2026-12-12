import { Alert, Platform } from 'react-native';

export interface DialogRequest {
  title: string;
  message?: string;
  okText: string;
  cancel: boolean;
  destructive: boolean;
  resolve: (ok: boolean) => void;
}

// Web'de tarayıcı alert/confirm'i (ör. gömülü çerçevelerde) engellenebilir;
// bunun yerine uygulama içi DialogHost kullanılır.
let host: ((r: DialogRequest) => void) | null = null;
export function registerDialogHost(fn: ((r: DialogRequest) => void) | null) {
  host = fn;
}

/** Bilgi mesajı */
export function showAlert(title: string, message?: string): void {
  if (Platform.OS === 'web') {
    host?.({ title, message, okText: 'Tamam', cancel: false, destructive: false, resolve: () => {} });
    return;
  }
  Alert.alert(title, message);
}

/** Onay sorusu */
export function askConfirm(title: string, message: string, okText = 'Tamam', destructive = false): Promise<boolean> {
  if (Platform.OS === 'web') {
    return new Promise((resolve) => {
      if (!host) return resolve(true);
      host({ title, message, okText, cancel: true, destructive, resolve });
    });
  }
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: 'Vazgeç', style: 'cancel', onPress: () => resolve(false) },
      { text: okText, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ]),
  );
}
