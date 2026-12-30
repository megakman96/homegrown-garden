/**
 * Subscription management via RevenueCat (react-native-purchases).
 *
 * SETUP CHECKLIST (one-time, before shipping):
 * 1. Create a RevenueCat account at revenuecat.com
 * 2. Create a project → add iOS app (bundle: com.homegrown.garden) + Android
 * 3. In App Store Connect: create a subscription product "gardengrid_premium_monthly"
 *    ($1.99/month) and "gardengrid_premium_annual" ($19.99/year)
 * 4. In RevenueCat dashboard: create an Entitlement "premium", an Offering "default",
 *    and add both packages to it
 * 5. Create an iOS Offer Code "GROWFREE" (free for 12 months) in App Store Connect →
 *    link it as a promotional offer in RevenueCat
 * 6. Replace REVENUECAT_API_KEY_IOS and REVENUECAT_API_KEY_ANDROID below
 *
 * NOTE: react-native-purchases is a native module — it requires an EAS build,
 * not Expo Go. The UI renders in Expo Go but purchases won't fire.
 */

import { Platform } from 'react-native';
import { pb } from './pb';
import { logError } from './error-log';

export const REVENUECAT_API_KEY_IOS     = 'appl_rhKjEZvNGBqMXlRakWxPIkFMfut';
export const REVENUECAT_API_KEY_ANDROID = 'test_nAYeLrnFeNqsVeXKFKcuOFMGbqO';
export const ENTITLEMENT_ID = 'premium';

let initialized = false;
let configuredUserId: string | null = null;
let initPromise: Promise<void> | null = null;

// Configure RevenueCat once, and switch appUserID via logIn() whenever a
// different user signs in on the same device so entitlements never leak across accounts.
export function initPurchases(userId: string): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  if (initialized && configuredUserId === userId) return Promise.resolve();

  const run = async () => {
    if (initPromise) await initPromise.catch(() => {});
    const apiKey = Platform.OS === 'ios' ? REVENUECAT_API_KEY_IOS : REVENUECAT_API_KEY_ANDROID;
    if (apiKey.startsWith('appl_REPLACE') || apiKey.startsWith('goog_REPLACE')) return;
    try {
      const Purchases = (await import('react-native-purchases')).default;
      if (!initialized) {
        Purchases.configure({ apiKey, appUserID: userId });
        initialized = true;
        configuredUserId = userId;
      } else if (configuredUserId !== userId) {
        await Purchases.logIn(userId);
        configuredUserId = userId;
      }
    } catch (e) {
      logError(e, 'subscription:initPurchases');
    }
  };

  initPromise = run();
  return initPromise;
}

export async function logoutPurchases(): Promise<void> {
  if (Platform.OS === 'web' || !initialized) return;
  try {
    await ensureInitialized();
    const Purchases = (await import('react-native-purchases')).default;
    const isAnon = await Purchases.isAnonymous().catch(() => true);
    if (!isAnon) {
      await Purchases.logOut();
    }
    configuredUserId = null;
  } catch (e) {
    logError(e, 'subscription:logoutPurchases');
  }
}

async function ensureInitialized() {
  if (initPromise) await initPromise;
}

export async function checkPremium(): Promise<boolean> {
  if (hasServerPromoGrant()) return true;
  if (Platform.OS === 'web') return false;
  await ensureInitialized();
  if (!initialized) return false;
  try {
    const Purchases = (await import('react-native-purchases')).default;
    const info = await Purchases.getCustomerInfo();
    return info.entitlements.active[ENTITLEMENT_ID] !== undefined;
  } catch (e) {
    logError(e, 'subscription:checkPremium');
    return false;
  }
}

export async function getOfferings() {
  if (Platform.OS === 'web') return null;
  await ensureInitialized();
  if (!initialized) return null;
  try {
    const Purchases = (await import('react-native-purchases')).default;
    return await Purchases.getOfferings();
  } catch (e) {
    logError(e, 'subscription:getOfferings');
    return null;
  }
}

export async function purchasePackage(pkg: any): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await ensureInitialized();
  if (!initialized) return false;
  try {
    const Purchases = (await import('react-native-purchases')).default;
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
  } catch (e: any) {
    if (e?.userCancelled) return false;
    logError(e, 'subscription:purchasePackage');
    throw e;
  }
}

export async function restorePurchases(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await ensureInitialized();
  if (!initialized) return false;
  try {
    const Purchases = (await import('react-native-purchases')).default;
    const info = await Purchases.restorePurchases();
    return info.entitlements.active[ENTITLEMENT_ID] !== undefined;
  } catch (e) {
    logError(e, 'subscription:restorePurchases');
    return false;
  }
}

// iOS Offer Code redemption sheet (opens App Store's promo code UI)
export async function presentOfferCodeSheet() {
  if (Platform.OS !== 'ios') return;
  await ensureInitialized();
  if (!initialized) return;
  try {
    const Purchases = (await import('react-native-purchases')).default;
    await (Purchases as any).presentCodeRedemptionSheet();
  } catch {}
}

// ── Server-side promo code grant (stored in PocketBase users.promo_expires) ──
// Requires PocketBase users collection to have:
//   promo_expires  DateTime (optional)
//   promo_code     Text (optional)

export function hasServerPromoGrant(): boolean {
  try {
    const user = (pb.authStore.record ?? pb.authStore.model) as any;
    if (!user?.promo_expires) return false;
    return new Date(user.promo_expires) > new Date();
  } catch { return false; }
}

