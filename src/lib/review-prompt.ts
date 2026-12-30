import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PROMPTED_AT_KEY = 'gg_review_prompted_at';
const WATER_COUNT_KEY = 'gg_review_water_count';
const COOLDOWN_MS = 90 * 24 * 60 * 60 * 1000; // 90 days

async function tryRequestReview(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const last = Number((await AsyncStorage.getItem(PROMPTED_AT_KEY)) ?? '0');
    if (last && Date.now() - last < COOLDOWN_MS) return;

    const StoreReview = await import('expo-store-review');
    if (await StoreReview.hasAction()) {
      await AsyncStorage.setItem(PROMPTED_AT_KEY, String(Date.now()));
      await StoreReview.requestReview();
    }
  } catch {}
}

/** Call after a user logs a harvest (high-delight moment). */
export async function maybePromptReviewAfterHarvest(): Promise<void> {
  await tryRequestReview();
}

/** Call after a user waters a plant; prompts on their 3rd watering. */
export async function maybePromptReviewAfterWatering(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const prev = Number((await AsyncStorage.getItem(WATER_COUNT_KEY)) ?? '0');
    const next = prev + 1;
    await AsyncStorage.setItem(WATER_COUNT_KEY, String(next));
    if (next === 3) {
      await tryRequestReview();
    }
  } catch {}
}
