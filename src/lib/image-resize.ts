import { Platform } from 'react-native';

/**
 * Resize and compress a picked/captured image before uploading to PocketBase
 * so modern 12-48 MP phone photos (~5-8 MB) shrink to ~150-250 KB.
 */
export async function compressImageForUpload(uri: string, maxWidth = 1200): Promise<string> {
  if (Platform.OS === 'web') return uri;
  try {
    const ImageManipulator = await import('expo-image-manipulator');
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: maxWidth } }],
      { compress: 0.75, format: ImageManipulator.SaveFormat.JPEG },
    );
    return result.uri;
  } catch {
    return uri;
  }
}
