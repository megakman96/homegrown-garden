# 🌱 GreenPlot (`homegrown-garden`)

**Plan your garden before you dig a single hole.**

GreenPlot is a privacy-first, offline-capable garden bed planner for iOS, Android, and Web — built with Expo, React Native, PocketBase (self-hosted), and RevenueCat.

## Features
- **Visual Garden Grid:** Custom bed shapes, sunlight zones per tile, primary crops + companion base/filler plants, and instant companion compatibility warnings.
- **267-Plant Global Catalogue:** Vegetables, herbs, fruits, and flowers with spacing, watering intervals, maturity windows, varieties, and illustrated plant icons.
- **Weather-Aware Watering:** Local Open-Meteo forecasts adjust schedules for rainfall and heat, plus 7-day dynamic local watering reminders.
- **Global Hardiness Zones & Season Planner:** Climate-derived hardiness zones for any coordinates on Earth, with indoor seed-start, transplant, and harvest timelines.
- **Harvest Tracking & Printable PDFs:** Log yields and progress photos, share gardens with family, and print PDF bed plans and plant cards.
- **Offline-First Sync:** Queues creates, updates, and deletes offline and reconciles IDs automatically on reconnect.

## Tech Stack
- **Client:** Expo SDK 54, React Native 0.81, Expo Router 6, React 19, `expo-image`, `expo-notifications`, `expo-image-manipulator`, `expo-store-review`
- **Backend:** Self-hosted [PocketBase](https://pocketbase.io/) on Proxmox LXC behind Nginx + Cloudflare Tunnel (`api.greenplot.us`)
- **Subscriptions:** RevenueCat (`react-native-purchases`) + server-side webhook sync

## Development

```bash
npm install
npx expo start
```

### Type-check
```bash
npx tsc --noEmit
```

### Building & Shipping (EAS / TestFlight)
```bash
# TestFlight build
eas build --platform ios --profile testflight

# Production App Store build & submit
eas build --platform ios --profile production --auto-submit
```

### Web Deployment (Self-Hosted LXC)
```bash
PROXMOX_HOST=root@192.168.2.2 LXC_ID=112 ./scripts/deploy.sh
```

## License
MIT — see [LICENSE](LICENSE).
