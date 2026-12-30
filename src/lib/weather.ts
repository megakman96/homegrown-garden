// Open-Meteo — free, no API key required
// Docs: https://open-meteo.com/en/docs
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_CACHE_TTL_MS = 45 * 60 * 1000; // 45 minutes

const weatherMemCache = new Map<string, { ts: number; data: WeatherData }>();

function localDateKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface GeoResult {
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string; // state/region
}

export async function searchCity(query: string): Promise<GeoResult[]> {
  if (!query.trim()) return [];
  const params = new URLSearchParams({ name: query.trim(), count: '6', language: 'en', format: 'json' });
  const res = await fetch(`${GEO_URL}?${params}`);
  if (!res.ok) return [];
  const json = await res.json();
  return (json.results ?? []).map((r: any) => ({
    name: r.name,
    latitude: r.latitude,
    longitude: r.longitude,
    country: r.country,
    admin1: r.admin1,
  }));
}

export interface WeatherDay {
  date: string;             // YYYY-MM-DD
  precipMm: number;         // total precipitation mm
  tempMaxC: number;
  tempMinC: number;
  evapotranspirationMm: number; // water lost from soil/plants
  isRainy: boolean;         // precipMm > 2
  isFuture: boolean;
  sunrise?: string;         // ISO datetime e.g. "2024-06-15T05:32"
  sunset?: string;          // ISO datetime e.g. "2024-06-15T20:45"
}

export interface WeatherData {
  timezone: string;
  latitude: number;
  longitude: number;
  days: WeatherDay[];
  locationName?: string;
}

export interface Location {
  latitude: number;
  longitude: number;
  name?: string;
}

export async function fetchWeather(location: Location, forceRefresh = false): Promise<WeatherData> {
  const cacheKey = `gg:wx:${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}`;
  const now = Date.now();

  if (!forceRefresh) {
    const mem = weatherMemCache.get(cacheKey);
    if (mem && now - mem.ts < WEATHER_CACHE_TTL_MS) {
      return { ...mem.data, locationName: location.name ?? mem.data.locationName };
    }
    try {
      const raw = Platform.OS === 'web'
        ? localStorage.getItem(cacheKey)
        : await AsyncStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { ts: number; data: WeatherData };
        if (now - parsed.ts < WEATHER_CACHE_TTL_MS) {
          weatherMemCache.set(cacheKey, parsed);
          return { ...parsed.data, locationName: location.name ?? parsed.data.locationName };
        }
      }
    } catch {}
  }

  const params = new URLSearchParams({
    latitude: location.latitude.toFixed(4),
    longitude: location.longitude.toFixed(4),
    daily: [
      'precipitation_sum',
      'temperature_2m_max',
      'temperature_2m_min',
      'et0_fao_evapotranspiration',
      'sunrise',
      'sunset',
    ].join(','),
    timezone: 'auto',
    past_days: '7',
    forecast_days: '14',
  });

  const res = await fetch(`${BASE_URL}?${params}`);
  if (!res.ok) throw new Error(`Weather API error: ${res.status}`);
  const json = await res.json();

  const today = localDateKey();

  const days: WeatherDay[] = (json.daily.time as string[]).map((date, i) => {
    const precip = json.daily.precipitation_sum[i] ?? 0;
    return {
      date,
      precipMm: precip,
      tempMaxC: json.daily.temperature_2m_max[i] ?? 0,
      tempMinC: json.daily.temperature_2m_min[i] ?? 0,
      evapotranspirationMm: json.daily.et0_fao_evapotranspiration[i] ?? 0,
      isRainy: precip > 2,
      isFuture: date >= today,
      sunrise: json.daily.sunrise?.[i] ?? undefined,
      sunset:  json.daily.sunset?.[i]  ?? undefined,
    };
  });

  const data: WeatherData = {
    timezone: json.timezone,
    latitude: json.latitude,
    longitude: json.longitude,
    days,
    locationName: location.name,
  };

  const entry = { ts: now, data };
  weatherMemCache.set(cacheKey, entry);
  try {
    const serialized = JSON.stringify(entry);
    if (Platform.OS === 'web') localStorage.setItem(cacheKey, serialized);
    else await AsyncStorage.setItem(cacheKey, serialized);
  } catch {}

  return data;
}

export function getBrowserLocation(): Promise<Location> {
  return new Promise((resolve, reject) => {
    if (!navigator?.geolocation) {
      reject(new Error('Geolocation not available'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      (err) => reject(err),
      { timeout: 10000 }
    );
  });
}

const LOCATION_KEY = 'garden_weather_location';

async function setLocal(key: string, value: string): Promise<void> {
  try {
    if (Platform.OS === 'web') { localStorage.setItem(key, value); return; }
    await AsyncStorage.setItem(key, value);
  } catch {}
}

async function getLocalWithLegacyFallback(key: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') return localStorage.getItem(key);
    const v = await AsyncStorage.getItem(key);
    if (v) return v;
    // Migrate legacy values previously stored in iOS Keychain (SecureStore)
    const { getItemAsync, deleteItemAsync } = await import('expo-secure-store');
    const legacy = await getItemAsync(key);
    if (legacy) {
      await AsyncStorage.setItem(key, legacy);
      await deleteItemAsync(key).catch(() => {});
      return legacy;
    }
  } catch {}
  return null;
}

async function removeLocal(key: string): Promise<void> {
  try {
    if (Platform.OS === 'web') { localStorage.removeItem(key); return; }
    await AsyncStorage.removeItem(key);
    const { deleteItemAsync } = await import('expo-secure-store');
    await deleteItemAsync(key).catch(() => {});
  } catch {}
}

export async function saveLocation(loc: Location): Promise<void> {
  await setLocal(LOCATION_KEY, JSON.stringify(loc));
}

export async function loadSavedLocation(): Promise<Location | null> {
  try {
    const raw = await getLocalWithLegacyFallback(LOCATION_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

export async function clearSavedLocation(): Promise<void> {
  await removeLocal(LOCATION_KEY);
}

export async function saveGardenLocation(gardenId: string, loc: Location): Promise<void> {
  const key = `garden_location_${gardenId}`;
  await setLocal(key, JSON.stringify(loc));
  // Also persist to PocketBase so shared users and other devices stay in sync
  try {
    const { pb } = await import('./pb');
    if (pb.authStore.isValid) {
      await pb.collection('gardens').update(gardenId, { location_json: JSON.stringify(loc) });
    }
  } catch {}
}

export async function loadGardenLocation(garden: { id: string; location_json?: string | null }): Promise<Location | null> {
  const key = `garden_location_${garden.id}`;
  try {
    const raw = await getLocalWithLegacyFallback(key);
    if (raw) {
      const p = JSON.parse(raw);
      if (p?.latitude != null) return p as Location;
    }
  } catch {}
  // Fall back to PocketBase field
  if (garden.location_json) {
    try {
      const parsed = typeof garden.location_json === 'string'
        ? JSON.parse(garden.location_json)
        : garden.location_json;
      if (parsed?.latitude != null && parsed?.longitude != null) return parsed as Location;
    } catch {}
  }
  return null;
}

// ─── WATERING LOGIC ───────────────────────────────────────────────────────────

export interface WateringAdvice {
  nextWateringDate: Date;
  skipReason: string | null;        // null means water as scheduled
  rainDelayDays: number;
  recentRainMm: number;             // last 3 days
  forecastRainMm: number;           // next 3 days
  adjustedIntervalDays: number;     // after heat/rain adjustment
}

/**
 * Given a plant's last watered date, base interval, and weather data,
 * returns smart watering advice.
 */
export function calculateWateringAdvice(
  lastWateredISO: string | null,
  baseIntervalDays: number,
  weather: WeatherData,
): WateringAdvice {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const lastWatered = lastWateredISO
    ? new Date(lastWateredISO)
    : new Date(today.getTime() - baseIntervalDays * 86_400_000);

  // Recent rain (last 3 days) — reduces need
  const past3 = weather.days.filter((d) => !d.isFuture).slice(-3);
  const recentRainMm = past3.reduce((s, d) => s + d.precipMm, 0);

  // Upcoming rain (next 3 days) — can delay watering
  const next3 = weather.days.filter((d) => d.isFuture).slice(0, 3);
  const forecastRainMm = next3.reduce((s, d) => s + d.precipMm, 0);

  // Heat adjustment: high temp speeds up drying
  const todayData = weather.days.find((d) => d.date === today.toISOString().slice(0, 10));
  const avgTempMax = weather.days
    .filter((d) => d.isFuture)
    .slice(0, 3)
    .reduce((s, d) => s + d.tempMaxC, 0) / 3;

  let adjustedInterval = baseIntervalDays;
  // Hot weather: reduce interval
  if (avgTempMax > 32) adjustedInterval = Math.max(1, adjustedInterval - 1);
  else if (avgTempMax > 27) adjustedInterval = Math.max(1, adjustedInterval - 0.5);
  // Cool weather: increase interval
  if (avgTempMax < 15) adjustedInterval = adjustedInterval + 1;

  // Rain reduction: significant recent rain adds ~3 days
  let rainDelayDays = 0;
  if (recentRainMm > 20) rainDelayDays = 3;
  else if (recentRainMm > 10) rainDelayDays = 2;
  else if (recentRainMm > 5) rainDelayDays = 1;

  const baseNextDate = new Date(lastWatered.getTime() + adjustedInterval * 86_400_000);
  const nextWateringDate = new Date(baseNextDate.getTime() + rainDelayDays * 86_400_000);

  // Check if rain is forecast before next watering
  let skipReason: string | null = null;
  if (forecastRainMm > 10) {
    const rainDay = next3.find((d) => d.precipMm > 3);
    if (rainDay && new Date(rainDay.date) <= nextWateringDate) {
      skipReason = `${rainDay.precipMm.toFixed(0)}mm rain forecast ${formatDate(rainDay.date)}`;
    }
  }
  if (recentRainMm > 15 && rainDelayDays > 0) {
    skipReason = skipReason ?? `${recentRainMm.toFixed(0)}mm rainfall in last 3 days`;
  }

  return {
    nextWateringDate,
    skipReason,
    rainDelayDays,
    recentRainMm,
    forecastRainMm,
    adjustedIntervalDays: Math.round(adjustedInterval),
  };
}

function formatDate(isoDate: string): string {
  const d = new Date(isoDate + 'T12:00:00');
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatDateShort(date: Date): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today.getTime() + 86_400_000);
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  if (d.getTime() === today.getTime()) return 'Today';
  if (d.getTime() === tomorrow.getTime()) return 'Tomorrow';
  if (d < today) {
    const daysAgo = Math.round((today.getTime() - d.getTime()) / 86_400_000);
    return `${daysAgo}d overdue`;
  }
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}
