import { ActionSheetIOS, Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { api } from '@/api/client';

export type PhotoSource = 'camera' | 'library';

/** Thrown when the person said no to the camera/gallery permission. */
export class PermissionDenied extends Error {}

/**
 * Take (or pick) a prescription photo, shrink it to a readable 1600px JPEG,
 * and upload it to the private prescriptions store. Resolves to the new file
 * id, or null when the person backed out of the camera.
 *
 * No auto edge-crop: the system camera with the person's own framing is what
 * we can promise; the picker's crop box is offered instead.
 */
export async function capturePrescription(source: PhotoSource): Promise<string | null> {
  const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new PermissionDenied('permission');

  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, allowsEditing: Platform.OS === 'android' };
  const picked = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (picked.canceled || !picked.assets?.length) return null;
  const asset = picked.assets[0];

  // Phone cameras shoot 4000px+; 1600 on the long side keeps handwriting legible.
  const ctx = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > 1600) {
    ctx.resize(asset.width >= asset.height ? { width: 1600 } : { height: 1600 });
  }
  const image = await (await ctx.renderAsync()).saveAsync({ compress: 0.75, format: SaveFormat.JPEG });

  const name = `prescription-${Date.now()}.jpg`;
  const form = new FormData();
  if (Platform.OS === 'web') {
    form.append('files', await (await fetch(image.uri)).blob(), name);
  } else {
    // React Native's FormData takes a {uri, name, type} file descriptor.
    form.append('files', { uri: image.uri, name, type: 'image/jpeg' } as unknown as Blob);
  }
  const res = await api<{ data: { files: { id: string | number }[] } }>('files/prescriptions/upload/', { method: 'POST', body: form });
  const id = res.data.files[0]?.id;
  return id == null ? null : String(id);
}

/** Camera or gallery: an action sheet on iOS, an alert on Android, gallery straight away on web. */
export function choosePhotoSource(labels: { title: string; camera: string; library: string; cancel: string }): Promise<PhotoSource | null> {
  return new Promise((resolve) => {
    if (Platform.OS === 'web') return resolve('library');
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({ title: labels.title, options: [labels.camera, labels.library, labels.cancel], cancelButtonIndex: 2 }, (i) =>
        resolve(i === 0 ? 'camera' : i === 1 ? 'library' : null),
      );
      return;
    }
    Alert.alert(labels.title, undefined, [
      { text: labels.camera, onPress: () => resolve('camera') },
      { text: labels.library, onPress: () => resolve('library') },
      { text: labels.cancel, style: 'cancel', onPress: () => resolve(null) },
    ], { cancelable: true, onDismiss: () => resolve(null) });
  });
}
