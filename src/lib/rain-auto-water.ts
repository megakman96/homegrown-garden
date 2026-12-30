import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { offlineList, offlineUpdate } from './offline-db';
import { pb } from './pb';
import { fetchWeather, loadGardenLocation } from './weather';
import { addActivityEntryAsync } from './activity-log';
import { getArchivedGardenIds } from './garden-archive';

const LAST_RUN_KEY = 'gg_rain_check_date';

function localDateKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function getLastRunDate(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') return localStorage.getItem(LAST_RUN_KEY);
    return AsyncStorage.getItem(LAST_RUN_KEY);
  } catch { return null; }
}

async function setLastRunDate(date: string): Promise<void> {
  try {
    if (Platform.OS === 'web') { localStorage.setItem(LAST_RUN_KEY, date); return; }
    await AsyncStorage.setItem(LAST_RUN_KEY, date);
  } catch {}
}

const RAIN_AUTO_MM = 10; // significant rainfall threshold for auto-marking

/**
 * Checks today's observed/current rainfall at each active garden's location.
 * Only active (non-dead, non-harvested) plants due today or earlier are
 * auto-marked watered when precipitation >= 10 mm. Never mutates `last_watered`
 * into the future based on unconfirmed forecasts. Runs at most once per local day.
 */
export async function checkRainAutoWater(userId: string): Promise<void> {
  if (Platform.OS === 'web') return;

  const today = localDateKey();
  const lastRun = await getLastRunDate();
  if (lastRun === today) return;

  try {
    const archivedIds = await getArchivedGardenIds();
    const uidFilter = pb.filter('user_id = {:uid}', { uid: userId });
    const gardens = await offlineList('gardens', userId, uidFilter);
    const plants  = await offlineList('plants',  userId, uidFilter);
    let anyWeatherChecked = false;

    const todayEndMs = new Date(`${today}T23:59:59`).getTime();

    for (const garden of gardens) {
      if (archivedIds.has((garden as any).id)) continue;

      const loc = await loadGardenLocation(garden as any).catch(() => null);
      if (!loc) continue;

      const weather = await fetchWeather(loc).catch(() => null);
      if (!weather) continue;
      anyWeatherChecked = true;

      const todayWeather = weather.days.find(d => d.date === today);
      if (!todayWeather || todayWeather.precipMm < RAIN_AUTO_MM) continue;

      const gardenPlants = plants.filter((p: any) => p.garden_id === (garden as any).id);
      const wateredISO = new Date(`${today}T12:00:00`).toISOString();

      for (const plant of gardenPlants) {
        const p = plant as any;
        if (p.health_status === 'dead' || p.health_status === 'harvested') continue;
        if (!p.water_interval_days || p.water_interval_days < 1) continue;

        const lastWatered = p.last_watered ? new Date(p.last_watered).getTime() : 0;
        const dueMs = lastWatered + p.water_interval_days * 86_400_000;

        if (dueMs <= todayEndMs) {
          await offlineUpdate('plants', userId, p.id, { last_watered: wateredISO });
          addActivityEntryAsync(userId, {
            type: 'water',
            plantId: p.id,
            plantName: p.name,
            gardenId: p.garden_id,
            notes: `Auto-watered: ${todayWeather.precipMm.toFixed(0)} mm rain today`,
          }).catch(() => {});
        }
      }
    }

    if (anyWeatherChecked || gardens.length === 0) {
      await setLastRunDate(today);
    }
  } catch {}
}
