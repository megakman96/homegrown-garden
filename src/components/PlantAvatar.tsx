import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Image } from 'expo-image';
import { getPlantIcon } from '@/lib/plant-icons';
import { findPlantKey } from '@/lib/plant-catalog';
import { PB_URL } from '@/lib/pb';
import { loadPlantIconOverrides, getCustomIconUrl, isIconCacheStale } from '@/lib/plant-icon-overrides';

interface Props {
  name: string;
  category?: string;
  size?: number;
}

// Singleton load promise — reset whenever the cache is declared stale
let overrideLoadPromise: Promise<void> | null = null;
// Remember icon URLs that 404'd so we don't re-request them on every list scroll
const failedStaticKeys = new Set<string>();

function ensureOverridesLoaded() {
  if (!overrideLoadPromise || isIconCacheStale()) {
    overrideLoadPromise = loadPlantIconOverrides().then(() => {});
  }
  return overrideLoadPromise;
}

function hostedIconUrl(key: string): string | null {
  if (!key || failedStaticKeys.has(key)) return null;
  if (Platform.OS === 'web') return `/plant-icons/${key}.png`;
  return PB_URL ? `${PB_URL}/plant-icons/${key}.png` : null;
}

export default function PlantAvatar({ name, category, size = 48 }: Props) {
  const { emoji } = getPlantIcon(name, category);
  // Prefer the catalog's canonical key (handles accents/hyphens like Jalapeño,
  // Black-Eyed Susan) so it matches how admin-uploaded icons are keyed;
  // fall back to a naive slug for custom names not in the catalog.
  const plantKey = findPlantKey(name) ?? name.toLowerCase().trim().replace(/\s+/g, '_').replace(/[^a-z_]/g, '');

  const [imageUrl, setImageUrl] = useState<string | null>(() => getCustomIconUrl(plantKey));
  const [staticFailed, setStaticFailed] = useState(() => failedStaticKeys.has(plantKey));

  useEffect(() => {
    setStaticFailed(failedStaticKeys.has(plantKey));
    setImageUrl(getCustomIconUrl(plantKey));
    ensureOverridesLoaded().then(() => {
      const url = getCustomIconUrl(plantKey);
      if (url) setImageUrl(url);
    });
  }, [plantKey]);

  const fontSize = size * 0.52;
  const fallbackStaticUrl = !imageUrl && !staticFailed ? hostedIconUrl(plantKey) : null;
  const displayUrl = imageUrl ?? fallbackStaticUrl;

  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: 'transparent' }]}>
      {displayUrl ? (
        <Image
          source={{ uri: displayUrl }}
          style={styles.image}
          contentFit="contain"
          cachePolicy="disk"
          transition={100}
          onError={() => {
            if (displayUrl === imageUrl) {
              setImageUrl(null);
            } else {
              failedStaticKeys.add(plantKey);
              setStaticFailed(true);
            }
          }}
        />
      ) : (
        <Text style={{ fontSize, lineHeight: size }}>{emoji}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
