import React, { useState, useEffect } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StyleSheet, Text, TouchableOpacity, View, ActivityIndicator, Platform } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Location from 'expo-location'
import AsyncStorage from '@react-native-async-storage/async-storage'

const STORAGE_KEY = '@lazy_weather_coords';

const loadingMessages = [
  "Just look outside.",
  "Consulting the sky...",
  "Gathering weather data so you don't have to walk to a window.",
  "Calculating how lazy you're being...",
  "Checking if it's unpleasant outside."
];

const lazyConditionsMap = {
  "0": "clear skies",
  "1": "mostly clear",
  "2": "partly cloudy",
  "3": "overcast",
  "45": "foggy",
  "48": "foggy with rime",
  "51": "a light drizzle",      
  "53": "some moderate drizzle",
  "55": "dense drizzle",
  "56": "a light freezing drizzle",
  "57": "dense freezing drizzle",
  "51": "a light drizzle",
  "61": "some light rain",     
  "63": "moderate rain",
  "65": "heavy rain",
  "66": "light freezing rain",
  "67": "heavy freezing rain",
  "71": "light snowfall",
  "73": "moderate snowfall",
  "75": "heavy snowfall",
  "77": "snow grains",
  "80": "some light rain showers", 
  "81": "moderate rain showers",
  "82": "violent rain showers",
  "85": "light snow showers",
  "86": "heavy snow showers",
  "95": "a thunderstorm",       
  "96": "a thunderstorm with light hail",
  "97": "a heavy thunderstorm",
  "99": "a severe thunderstorm with heavy hail"
};

export default function Homescreen() {
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMsg] = useState(() => loadingMessages[Math.floor(Math.random() * loadingMessages.length)]);
  const [locationName, setLocationName] = useState("GPSing...");

  useEffect(() => {
    async function initLocationAndWeather() {
      try {
        let lat = null;
        let lon = null;
        let cityLabel = null;

        // 1. Check AsyncStorage for cached location first for instant render
        const savedLocation = await AsyncStorage.getItem(STORAGE_KEY);
        if (savedLocation !== null) {
          const parsed = JSON.parse(savedLocation);
          lat = parsed.latitude;
          lon = parsed.longitude;
          cityLabel = parsed.cityLabel;
        }

        // 2. Request live permissions & update with fresh GPS coordinates
        const { status } = await Location.requestForegroundPermissionsAsync();
        
        if (status === 'granted') {
          const currentLocation = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });

          lat = currentLocation.coords.latitude;
          lon = currentLocation.coords.longitude;

          // Reverse geocode to get dynamic city/country name
          const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
          if (place) {
            const city = place.city || place.subregion || place.region || "UNKNOWN";
            const country = place.isoCountryCode || "";
            cityLabel = `${city.toUpperCase()}${country ? `, ${country}` : ''}`;
          }

          // Save fresh coordinates to AsyncStorage
          await AsyncStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ latitude: lat, longitude: lon, cityLabel })
          );
        }

        // If we still don't have coordinates after trying storage and GPS
        if (lat === null || lon === null) {
          setLocationName("LOCATION UNAVAILABLE");
          setLoading(false);
          return;
        }

        setLocationName(cityLabel || "UNKNOWN LOCATION");

        // 3. Fetch Weather Data from Open-Meteo using live coordinates
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`;
        const response = await fetch(url);
        const data = await response.json();

        setWeatherData({
          temp: Math.round(data.current.temperature_2m),
          code: String(data.current.weather_code),
        });

      } catch (err) {
        console.log("Error fetching location/weather:", err);
        setLocationName("ERROR LOADING");
      } finally {
        setLoading(false);
      }
    }

    initLocationAndWeather();
  }, []);

  const conditionText = weatherData 
    ? (lazyConditionsMap[weatherData.code] || "Weather is happening")
    : "";

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Text style={styles.locationName}>*{locationName}*</Text>
        <TouchableOpacity hitSlop={10}>
          <Ionicons name="settings-outline" size={22} color="#888" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color="#666" />
          <Text style={styles.loadingText}>{loadingMsg}</Text>
        </View>
      ) : (
        <View style={styles.mainContent}>
          {/* Main Headline Copy */}
          <View style={styles.headlineContainer}>
            <Text style={styles.introText}>Today's weather is</Text>
            <Text style={styles.boldHeadline}>ABOUT THE SAME</Text>
            <Text style={styles.introText}>as yesterday</Text>
            
            <Text style={styles.subDescription}>
              It will be {conditionText.toLowerCase()}.
            </Text>
          </View>

          {/* Bottom Breakdown Table */}
          <View style={styles.tableContainer}>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Morning</Text>
              <Text style={styles.rowVal}>{weatherData?.temp ? `${weatherData.temp - 2}°C` : '--'}</Text>
              <Text style={styles.rowIcon}>☼</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Noon</Text>
              <Text style={styles.rowVal}>{weatherData?.temp ? `${weatherData.temp}°C` : '--'}</Text>
              <Text style={styles.rowIcon}>☁</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Evening</Text>
              <Text style={styles.rowVal}>{weatherData?.temp ? `${weatherData.temp - 1}°C` : '--'}</Text>
              <Text style={styles.rowIcon}>☁</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Night</Text>
              <Text style={styles.rowVal}>{weatherData?.temp ? `${weatherData.temp - 3}°C` : '--'}</Text>
              <Text style={styles.rowIcon}>☁</Text>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    paddingHorizontal: 24,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  locationName: {
    color: '#888888',
    fontSize: 14,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#666666',
    fontSize: 14,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    textAlign: 'center',
  },
  mainContent: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: 40,
  },
  headlineContainer: {
    marginTop: 60,
  },
  introText: {
    color: '#cccccc',
    fontSize: 26,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '400',
  },
  boldHeadline: {
    color: '#ffffff',
    fontSize: 28,
    fontFamily: Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace',
    fontWeight: 'bold',
    marginVertical: 4,
    letterSpacing: 0.5,
  },
  subDescription: {
    color: '#555555',
    fontSize: 22,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    marginTop: 24,
  },
  tableContainer: {
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowLabel: {
    color: '#aaaaaa',
    fontSize: 16,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    width: 100,
  },
  rowVal: {
    color: '#cccccc',
    fontSize: 16,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    width: 60,
  },
  rowIcon: {
    color: '#888888',
    fontSize: 16,
  }
});