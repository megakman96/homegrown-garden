import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, Platform, KeyboardAvoidingView, Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { G, R, Shadow } from '@/constants/theme';
import { useAppTheme } from '@/contexts/theme-context';
import { PressableScale } from '@/components/ui/PressableScale';
import {
  getOfferings, purchasePackage, restorePurchases,
  checkPremium, presentOfferCodeSheet,
} from '@/lib/subscription';
import { notifyPremiumChanged } from '@/hooks/use-premium';

// RevenueCat offerings can arrive with `current` unset (e.g. the "default"
// offering isn't marked current for a storefront/segment) even though the
// packages themselves loaded fine. Falling back to the first available
// offering — instead of treating that as "no offerings" — avoids a false
// "Package not found" / paywall dead-end for anyone who hits that case.
function activeOffering(offerings: any) {
  return offerings?.current ?? Object.values(offerings?.all ?? {})[0] ?? null;
}

// Packages are matched by `packageType` (ANNUAL/MONTHLY), which is only set
// automatically when the RevenueCat package uses the standard `$rc_annual` /
// `$rc_monthly` identifiers. Fall back to matching on the package identifier
// so a differently-configured offering still resolves instead of erroring.
function findPackage(offering: any, kind: 'annual' | 'monthly') {
  const packages = offering?.availablePackages ?? [];
  const typeMatch = packages.find((p: any) => p.packageType === kind.toUpperCase());
  if (typeMatch) return typeMatch;
  return packages.find((p: any) => p.identifier?.toLowerCase().includes(kind));
}

// Only advertise a free trial when the store product actually carries a free
// introductory offer. Apple rejected build 28 (Guideline 3.1.2(c)) because the
// paywall hardcoded "14-day free trial" while the App Store subscriptions had
// no trial configured. Returns e.g. "14-day" or null when there is no trial.
function freeTrialLength(pkg: any): string | null {
  const intro = pkg?.product?.introPrice;
  if (!intro || intro.price !== 0) return null;
  const n = intro.periodNumberOfUnits * (intro.cycles || 1);
  const unit = String(intro.periodUnit ?? '').toLowerCase();
  if (!n || !unit) return null;
  return `${n}-${unit}`;
}

const FEATURES = [
  { emoji: '🌻', label: 'Unlimited gardens & plants', sub: 'Plan every bed and season without limits' },
  { emoji: '📄', label: 'Print garden plans', sub: 'Printable grid layout + per-plant cards' },
  { emoji: '🌦️', label: 'Weather-aware watering', sub: 'Local rain & heat forecasts adjust your schedule' },
  { emoji: '🤝', label: 'Garden sharing', sub: 'Collaborate with family & friends' },
  { emoji: '📅', label: 'Season planner', sub: 'Frost dates, indoor seed-start & harvest calendar' },
  { emoji: '📊', label: 'Multi-season insights', sub: 'Track every harvest year over year' },
];

export default function SubscriptionScreen() {
  const router = useRouter();
  const { isDark, colors } = useAppTheme();
  const bg     = isDark ? colors.bg     : G.foam;
  const cardBg = isDark ? colors.bgCard : G.cloud;
  const textPrim = isDark ? colors.text   : G.forest;
  const textSec  = isDark ? colors.textSec: G.stone;
  const border   = isDark ? colors.border : G.mist;

  const [offerings, setOfferings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [selectedPkg, setSelectedPkg] = useState<'monthly' | 'annual'>('annual');
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    Promise.all([checkPremium(), getOfferings()]).then(([premium, offs]) => {
      setIsPremium(premium);
      setOfferings(offs);
      setLoading(false);
    });
  }, []);

  async function handlePurchase() {
    if (!offerings) {
      Alert.alert(
        'Subscriptions unavailable',
        Platform.OS === 'web'
          ? 'Subscriptions can be managed inside the GreenPlot iOS or Android app.'
          : 'Could not reach the store right now. Please check your connection and try again.',
      );
      return;
    }
    const pkg = findPackage(activeOffering(offerings), selectedPkg);
    if (!pkg) { Alert.alert('Package not found', 'Please try again.'); return; }

    setPurchasing(true);
    try {
      const success = await purchasePackage(pkg);
      if (success) {
        setIsPremium(true);
        notifyPremiumChanged();
        Alert.alert('🎉 Welcome to GreenPlot Pro!', 'Enjoy all premium features. Happy growing!');
        router.back();
      }
    } catch (e: any) {
      Alert.alert('Purchase failed', e?.message ?? 'Something went wrong.');
    } finally {
      setPurchasing(false);
    }
  }

  async function handleRestore() {
    setPurchasing(true);
    try {
      const success = await restorePurchases();
      if (success) {
        setIsPremium(true);
        notifyPremiumChanged();
        Alert.alert('Restored!', 'Your premium access has been restored.');
        router.back();
      } else {
        Alert.alert('Nothing to restore', 'No active subscription found for this account.');
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Could not restore purchases.');
    } finally {
      setPurchasing(false);
    }
  }

  if (isPremium) {
    return (
      <View style={[styles.container, { backgroundColor: bg }]}>
        <LinearGradient colors={[G.forest, G.hunter]} style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </LinearGradient>
        <View style={styles.activeWrap}>
          <Text style={styles.activeEmoji}>🌟</Text>
          <Text style={[styles.activeTitle, { color: textPrim }]}>You're a Pro grower!</Text>
          <Text style={[styles.activeSub, { color: textSec }]}>All GreenPlot features are unlocked.</Text>
          <PressableScale style={styles.doneBtn} onPress={() => router.back()}>
            <LinearGradient colors={[G.sage, G.hunter]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.doneBtnGrad}>
              <Text style={styles.doneBtnText}>Back to app</Text>
            </LinearGradient>
          </PressableScale>
          <TouchableOpacity
            style={styles.manageBtn}
            onPress={() =>
              Linking.openURL(
                Platform.OS === 'android'
                  ? 'https://play.google.com/store/account/subscriptions'
                  : 'itms-apps://apps.apple.com/account/subscriptions',
              )
            }
          >
            <Text style={[styles.manageText, { color: textSec }]}>Manage or cancel subscription</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Monthly / annual package details from RevenueCat, or fallback display prices
  const offering  = activeOffering(offerings);
  const monthlyPkg = findPackage(offering, 'monthly');
  const annualPkg  = findPackage(offering, 'annual');
  const monthlyPrice = monthlyPkg?.product?.priceString ?? '$1.99';
  const annualPrice  = annualPkg?.product?.priceString  ?? '$19.99';
  const selectedPrice  = selectedPkg === 'annual' ? annualPrice : monthlyPrice;
  const selectedPeriod = selectedPkg === 'annual' ? 'year' : 'month';
  const selectedTrial  = freeTrialLength(selectedPkg === 'annual' ? annualPkg : monthlyPkg);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <LinearGradient colors={[G.forest, G.hunter]} style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Text style={styles.closeBtnText}>✕</Text>
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerEmoji}>🌱</Text>
          <Text style={styles.headerTitle}>GreenPlot Pro</Text>
          <Text style={styles.headerSub}>{monthlyPrice}/month or {annualPrice}/year</Text>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Features */}
        {FEATURES.map(f => (
          <View key={f.label} style={[styles.featureRow, { borderBottomColor: border }]}>
            <Text style={styles.featureEmoji}>{f.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.featureLabel, { color: textPrim }]}>{f.label}</Text>
              <Text style={[styles.featureSub, { color: textSec }]}>{f.sub}</Text>
            </View>
            <Text style={styles.checkmark}>✓</Text>
          </View>
        ))}

        {/* Plan picker */}
        <Text style={[styles.sectionTitle, { color: textPrim }]}>Choose your plan</Text>

        <TouchableOpacity
          style={[styles.planCard, { backgroundColor: cardBg, borderColor: selectedPkg === 'annual' ? G.hunter : border }]}
          onPress={() => setSelectedPkg('annual')}
        >
          <View style={[styles.planRadio, selectedPkg === 'annual' && styles.planRadioActive]} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={[styles.planName, { color: textPrim }]}>Annual</Text>
              <View style={styles.saveBadge}><Text style={styles.saveBadgeText}>SAVE 16%</Text></View>
            </View>
            <Text style={[styles.planSub, { color: textSec }]}>
              Billed {annualPrice} every year
            </Text>
          </View>
          <View style={styles.planPriceCol}>
            <Text style={[styles.planPriceMain, { color: textPrim }]}>{annualPrice}</Text>
            <Text style={[styles.planPricePeriod, { color: textSec }]}>per year</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.planCard, { backgroundColor: cardBg, borderColor: selectedPkg === 'monthly' ? G.hunter : border }]}
          onPress={() => setSelectedPkg('monthly')}
        >
          <View style={[styles.planRadio, selectedPkg === 'monthly' && styles.planRadioActive]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.planName, { color: textPrim }]}>Monthly</Text>
            <Text style={[styles.planSub, { color: textSec }]}>Billed {monthlyPrice} every month</Text>
          </View>
          <View style={styles.planPriceCol}>
            <Text style={[styles.planPriceMain, { color: textPrim }]}>{monthlyPrice}</Text>
            <Text style={[styles.planPricePeriod, { color: textSec }]}>per month</Text>
          </View>
        </TouchableOpacity>

        <Text style={[styles.billingNote, { color: textPrim }]}>
          {selectedPrice}/{selectedPeriod}, auto-renews until cancelled.
        </Text>
        {selectedTrial && (
          <Text style={[styles.trialNote, { color: textSec }]}>
            Includes a {selectedTrial} free trial. You'll be charged {selectedPrice} when the trial ends unless you cancel at least 24 hours before.
          </Text>
        )}

        {/* CTA */}
        <PressableScale
          style={[styles.ctaBtn, purchasing && { opacity: 0.6 }]}
          onPress={handlePurchase}
          disabled={purchasing || loading}
        >
          <LinearGradient colors={[G.sage, G.hunter]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.ctaBtnGrad}>
            {purchasing
              ? <ActivityIndicator color={G.cloud} />
              : <Text style={styles.ctaBtnText}>Subscribe for {selectedPrice}/{selectedPeriod}</Text>}
          </LinearGradient>
        </PressableScale>

        {/* Apple Offer Code */}
        {Platform.OS === 'ios' && (
          <TouchableOpacity onPress={presentOfferCodeSheet} style={styles.promoToggle}>
            <Text style={[styles.promoToggleText, { color: textSec }]}>Redeem an offer code</Text>
          </TouchableOpacity>
        )}

        {/* Restore */}
        <TouchableOpacity onPress={handleRestore} style={styles.restoreBtn} disabled={purchasing}>
          <Text style={[styles.restoreText, { color: textSec }]}>Restore previous purchase</Text>
        </TouchableOpacity>

        <Text style={[styles.legalText, { color: textSec }]}>
          {selectedTrial
            ? `Payment charged to your App Store / Google Play account after the ${selectedTrial} trial. `
            : 'Payment charged to your App Store / Google Play account at confirmation of purchase. '}
          Subscription auto-renews unless cancelled 24h before renewal.
        </Text>
        <View style={styles.legalLinks}>
          <TouchableOpacity onPress={() => router.push('/terms')}>
            <Text style={[styles.legalLink, { color: textSec }]}>Terms of Use</Text>
          </TouchableOpacity>
          <Text style={[styles.legalLinkDivider, { color: textSec }]}>·</Text>
          <TouchableOpacity onPress={() => router.push('/privacy')}>
            <Text style={[styles.legalLink, { color: textSec }]}>Privacy Policy</Text>
          </TouchableOpacity>
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:     { flex: 1 },
  header:        { paddingTop: Platform.OS === 'ios' ? 56 : 24, paddingBottom: 32, paddingHorizontal: 24 },
  closeBtn:      { alignSelf: 'flex-end', width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center' },
  closeBtnText:  { color: G.cloud, fontSize: 15, fontWeight: '600' },
  headerContent: { alignItems: 'center', marginTop: 8 },
  headerEmoji:   { fontSize: 44, marginBottom: 8 },
  headerTitle:   { fontSize: 26, fontWeight: '800', color: G.cloud, letterSpacing: -0.3 },
  headerSub:     { fontSize: 14, color: 'rgba(255,255,255,0.75)', marginTop: 4 },
  scroll:        { padding: 20, paddingTop: 16 },
  featureRow:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, gap: 12 },
  featureEmoji:  { fontSize: 22, width: 32, textAlign: 'center' },
  featureLabel:  { fontSize: 15, fontWeight: '600' },
  featureSub:    { fontSize: 12, marginTop: 2 },
  checkmark:     { fontSize: 16, color: G.sage, fontWeight: '700' },
  sectionTitle:  { fontSize: 17, fontWeight: '700', marginTop: 24, marginBottom: 12 },
  planCard:      { flexDirection: 'row', alignItems: 'center', borderRadius: R.lg, borderWidth: 2, padding: 16, marginBottom: 10, gap: 12 },
  planRadio:     { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: G.mist },
  planRadioActive:{ borderColor: G.hunter, backgroundColor: G.hunter },
  planName:      { fontSize: 16, fontWeight: '700' },
  planSub:       { fontSize: 12, marginTop: 3, lineHeight: 16 },
  planPriceCol:  { alignItems: 'flex-end' },
  planPriceMain: { fontSize: 21, fontWeight: '800' },
  planPricePeriod:{ fontSize: 11, marginTop: 1 },
  billingNote:   { fontSize: 15, fontWeight: '700', marginTop: 4, lineHeight: 20 },
  trialNote:     { fontSize: 12, marginTop: 2, marginBottom: 4, lineHeight: 17 },
  saveBadge:     { backgroundColor: G.sage, borderRadius: R.full, paddingHorizontal: 8, paddingVertical: 3 },
  saveBadgeText: { fontSize: 10, color: G.cloud, fontWeight: '800', letterSpacing: 0.5 },
  ctaBtn:        { marginTop: 8, borderRadius: R.lg, overflow: 'hidden', ...Shadow.card },
  ctaBtnGrad:    { paddingVertical: 16, alignItems: 'center' },
  ctaBtnText:    { color: G.cloud, fontWeight: '800', fontSize: 16 },
  promoToggle:    { alignItems: 'center', marginTop: 20 },
  promoToggleText:{ fontSize: 13 },
  restoreBtn:    { alignItems: 'center', marginTop: 16 },
  restoreText:   { fontSize: 13 },
  legalText:     { fontSize: 11, textAlign: 'center', marginTop: 16, lineHeight: 17 },
  legalLinks:    { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 10 },
  legalLink:     { fontSize: 12, textDecorationLine: 'underline' },
  legalLinkDivider: { fontSize: 12 },
  activeWrap:    { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  activeEmoji:   { fontSize: 64, marginBottom: 16 },
  activeTitle:   { fontSize: 24, fontWeight: '800', marginBottom: 8 },
  activeSub:     { fontSize: 15, textAlign: 'center', marginBottom: 32 },
  doneBtn:       { borderRadius: R.lg, overflow: 'hidden', ...Shadow.card, width: '100%' },
  doneBtnGrad:   { paddingVertical: 16, alignItems: 'center' },
  doneBtnText:   { color: G.cloud, fontWeight: '800', fontSize: 16 },
  manageBtn:     { marginTop: 20 },
  manageText:    { fontSize: 13, textDecorationLine: 'underline' },
});
