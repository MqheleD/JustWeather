import React, { useState, useEffect, useCallback } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StyleSheet, Text, TouchableOpacity, View, ActivityIndicator, Platform, ScrollView, RefreshControl } from 'react-native'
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

function getLazyHeadline(todayTemp, yesterdayTemp) {
  if (yesterdayTemp === undefined || yesterdayTemp === null) {
    return { top: "Today's weather is", bold: "SOMEWHAT MYSTERIOUS", bottom: "as records are missing" };
  }

  const diff = todayTemp - yesterdayTemp;

  if (diff > 4) {
    return { top: "Today's weather is", bold: "NOTICABLY HOTTER", bottom: "than yesterday. Regret your life choices." };
  } else if (diff < -4) {
    return { top: "Today's weather is", bold: "SIGNIFICANTLY COLDER", bottom: "than yesterday. Bundle up or freeze." };
  } else {
    return { top: "Today's weather is", bold: "ABOUT THE SAME", bottom: "as yesterday" };
  }
}

function formatDayName(dateString, index) {
  if (index === 0) return "Today";
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

export default function Homescreen() {
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMsg] = useState(() => loadingMessages[Math.floor(Math.random() * loadingMessages.length)]);
  const [locationName, setLocationName] = useState("GPSing...");
  
  const [showWeekly, setShowWeekly] = useState(false);

  const fetchWeatherAndLocation = async (fromCache = true) => {
    try {
      setLoading(true);

      let lat = null;
      let lon = null;
      let cityLabel = null;

      // 1. Check cache first unless explicitly bypassing (e.g., manual refresh)
      if (fromCache) {
        const savedLocation = await AsyncStorage.getItem(STORAGE_KEY);
        if (savedLocation !== null) {
          const parsed = JSON.parse(savedLocation);
          lat = parsed.latitude;
          lon = parsed.longitude;
          cityLabel = parsed.cityLabel;
        }
      }

      // 2. Request live permissions & update with fresh GPS coordinates
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status === 'granted') {
        const currentLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        lat = currentLocation.coords.latitude;
        lon = currentLocation.coords.longitude;

        const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
        if (place) {
          const city = place.city || place.subregion || place.region || "UNKNOWN";
          const country = place.isoCountryCode || "";
          cityLabel = `${city.toUpperCase()}${country ? `, ${country}` : ''}`;
        }

        await AsyncStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ latitude: lat, longitude: lon, cityLabel })
        );
      }

      if (lat === null || lon === null) {
        setLocationName("LOCATION UNAVAILABLE");
        return;
      }

      setLocationName(cityLabel || "UNKNOWN LOCATION");

      // 3. Fetch Weather Data from Open-Meteo
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&past_days=1&forecast_days=5`;
      const response = await fetch(url);
      const data = await response.json();

      const yesterdayTemp = data.daily?.temperature_2m_max?.[0] !== undefined 
        ? Math.round(data.daily.temperature_2m_max[0]) 
        : null;
      
      const todayTemp = Math.round(data.current.temperature_2m);

      const dailyForecast = data.daily.time.map((timeStr, idx) => {
        if (idx === 0) return null;
        return {
          date: timeStr,
          dayLabel: formatDayName(timeStr, idx - 1),
          maxTemp: Math.round(data.daily.temperature_2m_max[idx]),
          minTemp: Math.round(data.daily.temperature_2m_min[idx]),
          code: String(data.daily.weather_code[idx]),
        };
      }).filter(Boolean);

      setWeatherData({
        temp: todayTemp,
        yesterdayTemp: yesterdayTemp,
        code: String(data.current.weather_code),
        forecast: dailyForecast,
      });

    } catch (err) {
      console.log("Error fetching location/weather:", err);
      setLocationName("ERROR LOADING");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeatherAndLocation(true); // Initial mount checks cache
  }, []);

  const conditionText = weatherData 
    ? (lazyConditionsMap[weatherData.code] || "weather is happening")
    : "";

  const headline = weatherData 
    ? getLazyHeadline(weatherData.temp, weatherData.yesterdayTemp)
    : { top: "Today's weather is", bold: "LOADING...", bottom: "as yesterday" };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Bar with Tap-to-Refresh on Location Name */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => fetchWeatherAndLocation(false)} hitSlop={10}>
          <Text style={styles.locationName}>*{locationName}*</Text>
        </TouchableOpacity>
        <TouchableOpacity hitSlop={10}>
          <Ionicons name="settings-outline" size={22} color="#888" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollWrapper}
        refreshControl={
          <RefreshControl 
            refreshing={loading} 
            onRefresh={() => fetchWeatherAndLocation(false)} 
            tintColor="#666" 
          />
        }
      >
        {loading && !weatherData ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="small" color="#666" />
            <Text style={styles.loadingText}>{loadingMsg}</Text>
          </View>
        ) : (
          <View style={styles.mainContent}>
            {/* Main Headline Copy */}
            <View style={styles.headlineContainer}>
              <Text style={styles.introText}>{headline.top}</Text>
              <Text style={styles.boldHeadline}>{headline.bold}</Text>
              <Text style={styles.introText}>{headline.bottom}</Text>
              
              <Text style={styles.subDescription}>
                It will be {conditionText}.
              </Text>
            </View>

            {/* Unified Monospace List View */}
            <View style={styles.bottomSection}>
              <View style={styles.tableHeaderRow}>
                <Text style={styles.sectionHeader}>
                  {showWeekly ? "-- UPCOMING DAYS --" : "-- TODAY'S BREAKDOWN --"}
                </Text>
                <TouchableOpacity onPress={() => setShowWeekly(!showWeekly)}>
                  <Text style={styles.toggleButtonText}>
                    {showWeekly ? "[today]" : "[+ weekly]"}
                  </Text>
                </TouchableOpacity>
              </View>

              {showWeekly ? (
                <View style={styles.tableContainer}>
                  {weatherData?.forecast?.slice(1).map((item, index) => (
                    <View key={index} style={styles.row}>
                      <Text style={styles.rowLabel}>{item.dayLabel}</Text>
                      <Text style={styles.rowVal}>{item.maxTemp}° / {item.minTemp}°</Text>
                      <Text style={styles.rowSub} numberOfLines={1}>{lazyConditionsMap[item.code] || "uncertain"}</Text>
                    </View>
                  ))}
                </View>
              ) : (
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
              )}
            </View>
          </View>
        )}
      </ScrollView>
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
  scrollWrapper: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    minHeight: 300,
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
    paddingBottom: 24,
  },
  headlineContainer: {
    marginTop: 20,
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
  bottomSection: {
    marginTop: 40,
    marginBottom: 10,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionHeader: {
    color: '#444444',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 1,
  },
  toggleButtonText: {
    color: '#777777',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  tableContainer: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  rowLabel: {
    color: '#aaaaaa',
    fontSize: 15,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    width: 90,
  },
  rowVal: {
    color: '#cccccc',
    fontSize: 15,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    width: 95,
  },
  rowIcon: {
    color: '#888888',
    fontSize: 15,
  },
  rowSub: {
    color: '#666666',
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    flex: 1,
  }
});