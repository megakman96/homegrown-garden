import { ScrollView, View, Text, StyleSheet, Image, Linking, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { G, R, Shadow } from '@/constants/theme';
import { PressableScale } from '@/components/ui/PressableScale';

const APP_STORE_URL = 'https://apps.apple.com/app/id6777991410';

const FEATURES = [
  {
    emoji: '🗺️',
    title: 'Visual Raised-Bed Planner',
    desc: 'Draw your exact bed shape and sunlight zones before you dig a single hole. Add primary crops plus companion base plants.',
  },
  {
    emoji: '🌿',
    title: '267 Plants · Real Horticulture',
    desc: 'Vegetables, herbs, fruits, and flowers with companion planting rules, spacing, sun needs, water intervals, and varieties.',
  },
  {
    emoji: '🌧️',
    title: 'Weather-Smart Watering',
    desc: 'Connect your garden location to local Open-Meteo forecasts so rain delays watering and heat waves keep plants hydrated.',
  },
  {
    emoji: '📅',
    title: 'Frost Dates & Season Planner',
    desc: 'Automatic hardiness zone lookup for any climate on Earth with indoor seed-start, transplant, and harvest timelines.',
  },
  {
    emoji: '📄',
    title: 'Printable Garden Plans',
    desc: 'Export clean, print-ready PDF bed maps and per-plant reference cards you can take straight out to the yard.',
  },
  {
    emoji: '🧺',
    title: 'Harvest & Progress Tracking',
    desc: 'Log every harvest, attach progress photos, share beds with family, and compare yields across seasons.',
  },
];

export default function LandingPage() {
  const router = useRouter();

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.scroll}>
      {/* Hero */}
      <LinearGradient
        colors={[G.forest, G.hunter, G.fern]}
        locations={[0, 0.55, 1]}
        style={styles.hero}
      >
        <View style={styles.nav}>
          <View style={styles.navBrand}>
            <Image source={require('@/assets/images/icon.png')} style={styles.navIcon} />
            <Text style={styles.navTitle}>GreenPlot</Text>
          </View>
          <View style={styles.navActions}>
            <TouchableOpacity onPress={() => router.push('/(auth)/login' as any)} style={styles.navLoginBtn}>
              <Text style={styles.navLoginText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.heroInner}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>🌱 NO AI · NO ADS · NO TRACKING · INDIE-BUILT</Text>
          </View>
          <Text style={styles.heroTitle}>Plan your garden before you dig a single hole.</Text>
          <Text style={styles.heroSub}>
            Design raised beds to scale, check companion planting across 267 crops, get rain-aware watering schedules, and track every harvest.
          </Text>

          <View style={styles.ctaRow}>
            <PressableScale
              style={styles.primaryCta}
              onPress={() => Linking.openURL(APP_STORE_URL)}
            >
              <Text style={styles.primaryCtaText}>  Download on the App Store</Text>
            </PressableScale>

            <PressableScale
              style={styles.secondaryCta}
              onPress={() => router.push('/(auth)/login' as any)}
            >
              <Text style={styles.secondaryCtaText}>Open Web App →</Text>
            </PressableScale>
          </View>

          <Text style={styles.heroMeta}>Free to start · Syncs across iPhone, iPad &amp; Web</Text>
        </View>
      </LinearGradient>

      {/* Privacy manifesto strip */}
      <View style={styles.manifestoWrap}>
        <View style={styles.manifestoCard}>
          <Text style={styles.manifestoHeading}>Built for gardeners, not ad networks.</Text>
          <Text style={styles.manifestoBody}>
            No hallucinated AI plant advice. No creepy location tracking. No data brokers. Just reliable horticultural reference data, local weather forecasts, and a clean bed planner that stays out of your way.
          </Text>
          <View style={styles.pillarsRow}>
            <View style={styles.pillar}>
              <Text style={styles.pillarEmoji}>🔒</Text>
              <Text style={styles.pillarTitle}>Private by Design</Text>
              <Text style={styles.pillarSub}>Your garden stays yours. Delete anytime.</Text>
            </View>
            <View style={styles.pillar}>
              <Text style={styles.pillarEmoji}>📚</Text>
              <Text style={styles.pillarTitle}>267 Curated Crops</Text>
              <Text style={styles.pillarSub}>Real companion &amp; spacing data.</Text>
            </View>
            <View style={styles.pillar}>
              <Text style={styles.pillarEmoji}>📡</Text>
              <Text style={styles.pillarTitle}>Offline-Ready</Text>
              <Text style={styles.pillarSub}>Works in the backyard with no signal.</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Feature grid */}
      <View style={styles.section}>
        <Text style={styles.sectionEyebrow}>EVERYTHING YOU NEED FROM SEED TO HARVEST</Text>
        <Text style={styles.sectionTitle}>Simple, thoughtful garden planning</Text>
        <View style={styles.featureGrid}>
          {FEATURES.map(f => (
            <View key={f.title} style={styles.featureCard}>
              <Text style={styles.featureEmoji}>{f.emoji}</Text>
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.featureDesc}>{f.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Pricing */}
      <View style={[styles.section, styles.pricingSection]}>
        <Text style={styles.sectionEyebrow}>HONEST PRICING</Text>
        <Text style={styles.sectionTitle}>Free to grow. Pro for power gardeners.</Text>
        <View style={styles.pricingRow}>
          <View style={styles.priceCard}>
            <Text style={styles.priceTier}>Free</Text>
            <Text style={styles.priceAmount}>$0</Text>
            <Text style={styles.pricePer}>forever</Text>
            <Text style={styles.priceItem}>✓ 1 garden bed &amp; up to 15 plants</Text>
            <Text style={styles.priceItem}>✓ Full 267-plant companion catalogue</Text>
            <Text style={styles.priceItem}>✓ Daily watering reminders</Text>
            <Text style={styles.priceItem}>✓ Harvest logging &amp; progress photos</Text>
          </View>
          <View style={[styles.priceCard, styles.priceCardPro]}>
            <View style={styles.proBadge}>
              <Text style={styles.proBadgeText}>GREENPLOT PRO</Text>
            </View>
            <Text style={[styles.priceTier, { color: G.cloud }]}>Pro Grower</Text>
            <Text style={[styles.priceAmount, { color: G.cloud }]}>$19.99</Text>
            <Text style={[styles.pricePer, { color: G.mint }]}>per year (or $1.99/mo)</Text>
            <Text style={[styles.priceItem, { color: G.foam }]}>✓ Unlimited gardens &amp; plants</Text>
            <Text style={[styles.priceItem, { color: G.foam }]}>✓ Weather-aware rain &amp; heat watering</Text>
            <Text style={[styles.priceItem, { color: G.foam }]}>✓ Season planner &amp; frost timelines</Text>
            <Text style={[styles.priceItem, { color: G.foam }]}>✓ Printable PDF bed plans &amp; sharing</Text>
          </View>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerBrand}>🌱 GreenPlot — Garden Bed Planner</Text>
        <View style={styles.footerLinks}>
          <TouchableOpacity onPress={() => Linking.openURL(APP_STORE_URL)}>
            <Text style={styles.footerLink}>App Store</Text>
          </TouchableOpacity>
          <Text style={styles.footerDot}>·</Text>
          <TouchableOpacity onPress={() => router.push('/privacy' as any)}>
            <Text style={styles.footerLink}>Privacy Policy</Text>
          </TouchableOpacity>
          <Text style={styles.footerDot}>·</Text>
          <TouchableOpacity onPress={() => router.push('/terms' as any)}>
            <Text style={styles.footerLink}>Terms of Use</Text>
          </TouchableOpacity>
          <Text style={styles.footerDot}>·</Text>
          <TouchableOpacity onPress={() => router.push('/support' as any)}>
            <Text style={styles.footerLink}>Support</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: G.foam },
  scroll: { flexGrow: 1 },

  hero: { paddingBottom: 72, paddingHorizontal: 24, paddingTop: 20 },
  nav: {
    maxWidth: 1080, width: '100%', alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 56,
  },
  navBrand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  navIcon: { width: 36, height: 36, borderRadius: 9 },
  navTitle: { fontSize: 20, fontWeight: '800', color: G.cloud, letterSpacing: -0.3 },
  navActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  navLoginBtn: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: R.full,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)',
  },
  navLoginText: { color: G.cloud, fontWeight: '700', fontSize: 14 },

  heroInner: { maxWidth: 760, width: '100%', alignSelf: 'center', alignItems: 'center' },
  pill: {
    backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: R.full,
    paddingHorizontal: 14, paddingVertical: 6, marginBottom: 20,
  },
  pillText: { color: G.mint, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  heroTitle: {
    fontSize: 44, fontWeight: '800', color: G.cloud, textAlign: 'center',
    lineHeight: 50, letterSpacing: -1, marginBottom: 18,
  },
  heroSub: {
    fontSize: 18, color: G.dew, textAlign: 'center', lineHeight: 28,
    maxWidth: 620, marginBottom: 32,
  },
  ctaRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14 },
  primaryCta: {
    backgroundColor: G.cloud, borderRadius: R.lg, paddingHorizontal: 26, paddingVertical: 16,
    ...Shadow.card,
  },
  primaryCtaText: { color: G.forest, fontSize: 16, fontWeight: '800' },
  secondaryCta: {
    backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: R.lg,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)',
    paddingHorizontal: 24, paddingVertical: 16,
  },
  secondaryCtaText: { color: G.cloud, fontSize: 16, fontWeight: '700' },
  heroMeta: { color: G.mint, fontSize: 13, marginTop: 18, opacity: 0.9 },

  manifestoWrap: { paddingHorizontal: 24, marginTop: -36, marginBottom: 48 },
  manifestoCard: {
    maxWidth: 960, width: '100%', alignSelf: 'center',
    backgroundColor: G.cloud, borderRadius: R.xl, padding: 32,
    borderWidth: 1, borderColor: G.mist, ...Shadow.float,
  },
  manifestoHeading: { fontSize: 24, fontWeight: '800', color: G.forest, textAlign: 'center', marginBottom: 10 },
  manifestoBody: { fontSize: 15, color: G.stone, textAlign: 'center', lineHeight: 24, maxWidth: 680, alignSelf: 'center', marginBottom: 28 },
  pillarsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'center' },
  pillar: { flex: 1, minWidth: 200, backgroundColor: G.foam, borderRadius: R.lg, padding: 18, alignItems: 'center' },
  pillarEmoji: { fontSize: 28, marginBottom: 8 },
  pillarTitle: { fontSize: 15, fontWeight: '800', color: G.forest, marginBottom: 4 },
  pillarSub: { fontSize: 13, color: G.stone, textAlign: 'center', lineHeight: 19 },

  section: { maxWidth: 1040, width: '100%', alignSelf: 'center', paddingHorizontal: 24, paddingVertical: 32 },
  sectionEyebrow: { fontSize: 11, fontWeight: '800', color: G.fern, letterSpacing: 1.2, textAlign: 'center', marginBottom: 8 },
  sectionTitle: { fontSize: 30, fontWeight: '800', color: G.forest, textAlign: 'center', letterSpacing: -0.5, marginBottom: 28 },

  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'center' },
  featureCard: {
    flex: 1, minWidth: 280, maxWidth: 320,
    backgroundColor: G.cloud, borderRadius: R.lg, padding: 22,
    borderWidth: 1, borderColor: G.mist, ...Shadow.soft,
  },
  featureEmoji: { fontSize: 30, marginBottom: 10 },
  featureTitle: { fontSize: 17, fontWeight: '800', color: G.forest, marginBottom: 6 },
  featureDesc: { fontSize: 14, color: G.stone, lineHeight: 21 },

  pricingSection: { paddingBottom: 56 },
  pricingRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, justifyContent: 'center' },
  priceCard: {
    flex: 1, minWidth: 280, maxWidth: 380,
    backgroundColor: G.cloud, borderRadius: R.xl, padding: 28,
    borderWidth: 1.5, borderColor: G.mist, ...Shadow.soft,
  },
  priceCardPro: { backgroundColor: G.forest, borderColor: G.sage, ...Shadow.card },
  proBadge: {
    alignSelf: 'flex-start', backgroundColor: G.sage, borderRadius: R.full,
    paddingHorizontal: 10, paddingVertical: 4, marginBottom: 12,
  },
  proBadgeText: { color: G.cloud, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  priceTier: { fontSize: 18, fontWeight: '800', color: G.forest },
  priceAmount: { fontSize: 38, fontWeight: '800', color: G.forest, marginTop: 6 },
  pricePer: { fontSize: 13, color: G.stone, marginBottom: 18 },
  priceItem: { fontSize: 14, color: G.ink, lineHeight: 26 },

  footer: {
    borderTopWidth: 1, borderTopColor: G.mist, backgroundColor: G.cloud,
    paddingVertical: 28, paddingHorizontal: 24, alignItems: 'center', gap: 10,
  },
  footerBrand: { fontSize: 14, fontWeight: '700', color: G.forest },
  footerLinks: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  footerLink: { fontSize: 13, color: G.hunter, fontWeight: '600' },
  footerDot: { fontSize: 13, color: G.stone },
});
