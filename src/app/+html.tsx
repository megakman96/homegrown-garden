import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />

        {/* SEO & Social */}
        <title>GreenPlot — Raised Bed &amp; Vegetable Garden Planner</title>
        <meta
          name="description"
          content="Design raised beds, check companion planting across 267 plants, get weather-aware watering schedules, and track harvests. No AI, no ads, no tracking."
        />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="GreenPlot — Raised Bed &amp; Vegetable Garden Planner" />
        <meta
          property="og:description"
          content="Plan your garden before you dig a single hole. 267 plants, companion planting, frost zones, weather-smart watering, and printable bed plans. Private by design."
        />
        <meta property="og:image" content="/assets/images/icon-512.png" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content="GreenPlot — Garden Bed Planner" />
        <meta
          name="twitter:description"
          content="267 plants, companion planting, frost zones, rain-smart watering, and printable plans. No AI. No tracking."
        />

        {/* iOS Smart App Banner */}
        <meta name="apple-itunes-app" content="app-id=6777991410" />

        {/* PWA */}
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#1b4332" />

        {/* iOS PWA */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="GreenPlot" />
        <link rel="apple-touch-icon" href="/assets/images/apple-touch-icon.png" />

        <link rel="icon" href="/favicon.ico" />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
