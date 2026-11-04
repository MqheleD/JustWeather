# Just Weather ⛅

> **The zero-fluff, minimalist weather app for when you just want to know if it's going to rain.**

## 📖 About

**Just Weather** is a stark, typography-first weather app inspired by terminal interfaces and editorial layouts. Instead of overwhelming you with complex radar screens, barometers, and 10-day graphs, **Just Weather** answers the simple human question: *What is the sky doing right now?*

Built with React Native and Expo, it queries real-time weather data with zero account setup, zero API key dependencies, and persistent offline coordinate caching.

## ✨ Features

* ⚡ **Zero-Friction Weather:** Uses Open-Meteo—no API keys or sign-ups required.
* 🎯 **Editorial Monospace Design:** Clean, stark black-and-white theme inspired by retro terminals and modern minimalist UI.
* 💬 **Sarcastic Loading Messages:** Provides low-effort commentary while pulling real-time data.
* 📍 **Smart GPS & Caching:** Uses `expo-location` with `AsyncStorage` caching so the app loads instantly without waiting on GPS every launch.
* 🗣️ **Natural Language Conditions:** Weather conditions mapped directly to sound like normal human speech (*"It will be a light drizzle."*).

## 🛠️ Tech Stack

* **Framework:** [React Native](https://reactnative.dev/) (via [Expo](https://expo.dev/))
* **Navigation & Icons:** `@expo/vector-icons` (Ionicons)
* **Location & Geocoding:** `expo-location`
* **Data Persistence:** `@react-native-async-storage/async-storage`
* **Weather API:** [Open-Meteo API](https://open-meteo.com/) (Free, open-source weather forecasting)

## 🚀 Getting Started

### Prerequisites

Ensure you have Node.js and `npm` or `yarn` installed, along with the Expo Go app on your iOS/Android device.

### Installation

1. **Clone the repository:**

   ```bash
   git clone https://github.com/your-username/just-weather.git
   cd just-weather
   ```

2. **Install dependencies:**

   ```bash
   npx expo install @react-native-async-storage/async-storage expo-location @expo/vector-icons react-native-safe-area-context
   ```

3. **Start the development server:**

   ```bash
   npx expo start
   ```

4. **Run on your device:**

   * Scan the QR code in your terminal using **Expo Go** (Android) or the **Camera App** (iOS).

## 📱 iOS Permission Configuration

To allow `expo-location` to fetch real-time weather for the user's current city on iOS, add the permission prompt key to your `app.json`:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-location",
        {
          "locationWhenInUsePermission": "Allow Just Weather to access your location for accurate weather forecasts."
        }
      ]
    ]
  }
}
```

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.