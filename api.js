// ==========================================
// VOYAGE API LAYER (api.js)
// ==========================================

const VoyageAPI = (() => {
    const OTM_BASE = "https://api.opentripmap.com/0.1/en/places";
    const WEATHER_BASE = "https://api.open-meteo.com/v1/forecast";
    const GEOCODE_BASE = "https://geocoding-api.open-meteo.com/v1/search";
    const RATES_URL = "https://open.er-api.com/v6/latest/USD";

    const geocodeCache = new Map();

    function getOpenTripMapKey() {
        return typeof window.VOYAGE_OTM_API_KEY === "string"
            ? windowVOYAGE_OTM_API_KEY.trim()
            : "";
    }

    function describeWeatherCode(code) {
        const c = Number(code);
        if (c === 0) return "Clear sky";
        if (c === 1) return "Mainly clear";
        if (c === 2) return "Partly cloudy";
        if (c === 3) return "Overcast";
        if (c === 45 || c === 48) return "Foggy";
        if (c >= 51 && c <= 57) return "Drizzle";
        if (c >= 61 && c <= 67) return "Rain";
        if (c >= 71 && c <= 77) return "Snow";
        if (c >= 80 && c <= 82) return "Rain showers";
        if (c >= 85 && c <= 86) return "Snow showers";
        if (c >= 95) return "Thunderstorm";
        return "Variable weather";
    }

    function getCurrentUserLocation(timeoutMs = 8000) {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error("Geolocation is not supported by this browser."));
                return;
            }
            navigator.geolocation.getCurrentPosition(
                pos => {
                    const lat = Number(pos.coords.latitude);
                    const lon = Number(pos.coords.longitude);
                    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
                        reject(new Error("Invalid coordinates received."));
                        return;
                    }
                    resolve({
                        name: "My Current Location",
                        displayName: `My Location (${lat.toFixed(3)}, ${lon.toFixed(3)})`,
                        lat,
                        lon,
                        isCurrentUserLocation: true
                    });
                },
                err => {
                    reject(new Error(err?.message || "Unable to read your current location."));
                },
                { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60000 }
            );
        });
    }

    async function searchLocation(query) {
        const cleaned = String(query || "").trim();
        if (!cleaned || cleaned.length > 120) return null;

        const cacheKey = cleaned.toLowerCase();
        if (geocodeCache.has(cacheKey)) {
            return geocodeCache.get(cacheKey);
        }

        const queries = [cleaned];
        if (cleaned.includes(",")) {
            const firstPart = cleaned.split(",")[0].trim();
            if (firstPart && firstPart.toLowerCase() !== cacheKey) {
                queries.push(firstPart);
            }
        }

        for (const q of queries) {
            try {
                const url = `${GEOCODE_BASE}?name=${encodeURIComponent(q)}&count=1&language=en&format=json`;
                const res = await fetch(url);
                if (!res.ok) continue;
                const data = await res.json();
                if (data && Array.isArray(data.results) && data.results.length > 0) {
                    const hit = data.results[0];
                    const displayName = [
                        hit.name,
                        hit.admin1 && hit.admin1 !== hit.name ? hit.admin1 : "",
                        hit.country || ""
                    ].filter(Boolean).join(", ");

                    const result = {
                        name: String(hit.name || ""),
                        country: String(hit.country || hit.admin1 || "Custom Location"),
                        countryCode: String(hit.country_code || "").toUpperCase(),
                        displayName,
                        lat: Number(hit.latitude),
                        lon: Number(hit.longitude)
                    };
                    geocodeCache.set(cacheKey, result);
                    return result;
                }
            } catch (_) {
                // Try next query candidate
            }
        }

        return null;
    }

    async function fetchWeather(lat, lon, days = 3) {
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
            throw new Error("Valid coordinates are required for weather forecast.");
        }
        const forecastDays = Math.min(Math.max(Number(days) || 3, 1), 7);
        const url = `${WEATHER_BASE}?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=${forecastDays}&timezone=auto`;
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error("Weather request failed (" + res.status + ")");
        }
        return await res.json();
    }

    async function fetchPlaces(lat, lon, radius = 20000) {
        const apiKey = getOpenTripMapKey();
        if (!apiKey) {
            throw new Error("No OpenTripMap API key configured. Set window.VOYAGE_OTM_API_KEY in config.js to enable live attraction lookups.");
        }
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
            throw new Error("Valid coordinates are required for attraction lookup.");
        }
        const safeRadius = Math.min(Math.max(Number(radius) || 20000, 1000), 50000);
        const url = `${OTM_BASE}/radius?radius=${safeRadius}&lon=${encodeURIComponent(lon)}&lat=${encodeURIComponent(lat)}&limit=24&rate=2&format=json&apikey=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error("OpenTripMap request failed (" + res.status + ")");
        }
        const data = await res.json();
        if (!Array.isArray(data)) {
            throw new Error("No attraction data returned.");
        }
        return data.filter(p => p && p.name && p.point && Number.isFinite(Number(p.point.lat)) && Number.isFinite(Number(p.point.lon)));
    }

    async function fetchPlaceDetails(xid) {
        const apiKey = getOpenTripMapKey();
        if (!apiKey) {
            throw new Error("API key required for attraction details.");
        }
        const cleanXid = String(xid || "").trim();
        if (!cleanXid) {
            throw new Error("Invalid attraction identifier.");
        }
        const url = `${OTM_BASE}/xid/${encodeURIComponent(cleanXid)}?apikey=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error("Details unavailable (" + res.status + ")");
        }
        return await res.json();
    }

    async function fetchExchangeRates() {
        const res = await fetch(RATES_URL);
        if (!res.ok) {
            throw new Error("Exchange rate request failed (" + res.status + ")");
        }
        const data = await res.json();
        if (!data || !data.rates || typeof data.rates !== "object") {
            throw new Error("Invalid exchange rate payload");
        }
        return data;
    }

    return {
        getOpenTripMapKey,
        describeWeatherCode,
        getCurrentUserLocation,
        searchLocation,
        fetchWeather,
        fetchPlaces,
        fetchPlaceDetails,
        fetchExchangeRates
    };
})();
