# Voyage

### Travel more. Plan smarter. Explore together.

Voyage is a browser-based travel companion for planning trips, discovering places, organizing travel essentials, and coordinating low-budget group adventures. It runs as a static website, so you can explore the app without installing packages or configuring a backend.

## What Voyage does

Voyage brings the practical parts of a trip into one place:

- **Explore destinations** with curated travel inspiration, estimated starting budgets, and a personal wishlist.
- **Plan a trip** with travel dates, group size, accommodation, transport, dining style, and budget estimates. Build a suggested itinerary or customize stops around your interests and preferred daily pace.
- **Discover nearby places** and share points of interest with a Trip Room.
- **Find travel buddies** through a low-budget trip board. Join a room, combine contributions, chat, pin a public meetup landmark, and track location-tagged shared expenses.
- **Check travel details** with a currency converter, weather information, and distance and location tools.
- **Get ready to go** with a packing checklist, pre-departure reminders, a travel journal with photo attachments, and practical safety guidance.
- **Ask Voyage AI** for concise, travel-focused planning help.

## Standout features

### Shared Trip Rooms

The Buddy Board includes ready-to-try sample trips in Hyderabad, Jaipur, Manali, and Goa. Each demo room has multiple travelers, pooled contributions, sample chat, a pinned meetup point, and shared expenses. Join a room to try the pool calculations and coordination tools immediately.

Trip Rooms work locally in your browser by default. An optional Firebase Realtime Database configuration enables cross-device sync.

### Flexible trip planning

Choose between a smart itinerary and a customized plan. Adjust trip dates, travel party size, budget, lodging, transport, travel style, interests, and daily pace, then save plans in your browser.

### Useful before, during, and after the trip

Use Voyage to prepare with checklists and reminders, coordinate with a group during the trip, and save photos and notes in your journal afterward.

## Deploy

Voyage is a static website: there is no package installation, build command, or backend required for the local demo experience. It can be published with a static host such as GitHub Pages, Netlify, or Vercel.

1. Push the project files to your hosting provider.
2. Set the publish/output directory to the repository root and leave the build command empty.
3. Publish `travel explore.html` as the site entry page. Its URL path contains a space, so it will usually appear as `/travel%20explore.html`. To use the domain root instead, configure your host to redirect or rewrite `/` to that page.
4. Keep `ai.js` alongside the HTML file. If you want key-based integrations, also make `config.js` available at the site root.

The repository intentionally ignores `config.js`, so it will not be included when deploying directly from Git. Create it as a deployment asset or add it through your host's deployment workflow; do not commit real credentials. Browser-side API keys are visible to visitors, so restrict them with the provider and use a server-side proxy for production secrets. Configure Firebase Realtime Database security rules before enabling shared access.

## Optional integrations

The app's core screens and local demo Trip Rooms work without API keys. Some live features need internet access or optional provider configuration:

| Integration | Enables |
| --- | --- |
| OpenTripMap | Live attraction and place lookups |
| Gemini | Voyage AI chat |
| Firebase Realtime Database | Trip Room sync across devices |
| Open-Meteo and exchange-rate service | Weather and currency data |

The HTML loads `config.js`, which is intentionally excluded from Git. To enable key-based integrations in your own copy, create a local `config.js` with your own provider credentials, for example:

```js
window.VOYAGE_OTM_API_KEY = "YOUR_OPENTRIPMAP_API_KEY";
window.VOYAGE_GEMINI_API_KEY = "YOUR_GEMINI_API_KEY";
window.VOYAGE_GEMINI_MODEL = "gemini-2.5-flash-lite";

// Optional: Firebase project settings for Realtime Database sync.
window.VOYAGE_FIREBASE_CONFIG = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_FIREBASE_AUTH_DOMAIN",
  databaseURL: "YOUR_FIREBASE_DATABASE_URL",
  projectId: "YOUR_FIREBASE_PROJECT_ID",
  appId: "YOUR_FIREBASE_APP_ID"
};
```

Keep real credentials out of source control. Browser-side API keys are visible to users, so restrict them with the provider and use a server-side proxy for production deployments. Configure Firebase Realtime Database security rules before enabling shared access.

## Project files

- `travel explore.html` — the main static app, interface, and most interactive features.
- `ai.js` — Voyage AI chat behavior.
- `api.js` — standalone reusable helpers for location, weather, places, and exchange-rate requests; it is not currently loaded by the main HTML page.
- `config.js` — local, ignored provider configuration; supply your own credentials if needed.
