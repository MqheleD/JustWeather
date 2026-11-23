//Homescreen
import React, { useState, useEffect } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StyleSheet, Text, TouchableOpacity, View, ActivityIndicator, Platform, ScrollView, RefreshControl } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Location from 'expo-location'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useRouter } from 'expo-router'
import { requestWidgetUpdate } from 'react-native-android-widget'

import { useSettings } from '@/context/settings-context'
import { useTheme } from '@/hooks/use-theme'
import { HelloWidget } from '../../widgets/HelloWidget'

const STORAGE_KEY = '@lazy_weather_coords';
const WIDGET_SYNC_KEY = '@lazy_weather_sync';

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
  const router = useRouter();
  const theme = useTheme();
  const { formatTemp, formatWindSpeed } = useSettings();

  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMsg] = useState(() => loadingMessages[Math.floor(Math.random() * loadingMessages.length)]);
  const [locationName, setLocationName] = useState("GPSing...");
  
  const [showWeekly, setShowWeekly] = useState(false);

  const isMono = Platform.OS === 'ios' ? 'Courier' : 'monospace';
  const isMonoBold = Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace';

  const fetchWeatherAndLocation = async (fromCache = true) => {
    try {
      setLoading(true);

      let lat = null;
      let lon = null;
      let cityLabel = null;

      if (fromCache) {
        const savedLocation = await AsyncStorage.getItem(STORAGE_KEY);
        if (savedLocation !== null) {
          const parsed = JSON.parse(savedLocation);
          lat = parsed.latitude;
          lon = parsed.longitude;
          cityLabel = parsed.cityLabel;
        }
      }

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

      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&past_days=1&forecast_days=5`;
      const response = await fetch(url);
      const data = await response.json();

      const yesterdayTemp = data.daily?.temperature_2m_max?.[0] !== undefined 
        ? Math.round(data.daily.temperature_2m_max[0]) 
        : null;
      
      const todayTemp = Math.round(data.current.temperature_2m);
      const conditionCode = String(data.current.weather_code);
      const conditionStr = lazyConditionsMap[conditionCode] || "weather is happening";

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
        code: conditionCode,
        forecast: dailyForecast,
      });

      // Push latest snapshot to shared storage for the native widget
      const currentWind = data.current?.wind_speed_10m ?? 15;
      const widgetPayload = {
        city: cityLabel || "CURRENT LOCATION",
        todayTemp: formatTemp(todayTemp),
        yesterdayTemp: yesterdayTemp !== null ? formatTemp(yesterdayTemp) : '--',
        condition: conditionStr,
        wind: formatWindSpeed(currentWind),
        morningTemp: formatTemp(todayTemp - 2),
        noonTemp: formatTemp(todayTemp),
      };

      await AsyncStorage.setItem(
        WIDGET_SYNC_KEY,
        JSON.stringify(widgetPayload)
      );

      try {
        requestWidgetUpdate({
          widgetName: 'Hello',
          renderWidget: () => (
            <HelloWidget
              city={widgetPayload.city}
              todayTemp={widgetPayload.todayTemp}
              yesterdayTemp={widgetPayload.yesterdayTemp}
              condition={widgetPayload.condition}
              wind={widgetPayload.wind}
              morningTemp={widgetPayload.morningTemp}
              noonTemp={widgetPayload.noonTemp}
            />
          ),
        });
      } catch (err) {
        // Safe in dev if widget not added to homescreen
      }

    } catch (err) {
      console.log("Error fetching location/weather:", err);
      setLocationName("ERROR LOADING");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeatherAndLocation(true);
  }, []);

  const conditionText = weatherData 
    ? (lazyConditionsMap[weatherData.code] || "weather is happening")
    : "";

  const headline = weatherData 
    ? getLazyHeadline(weatherData.temp, weatherData.yesterdayTemp)
    : { top: "Today's weather is", bold: "LOADING...", bottom: "as yesterday" };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => fetchWeatherAndLocation(false)} hitSlop={10}>
          <Text style={[styles.locationName, { color: theme.textMuted, fontFamily: isMono }]}>
            *{locationName}*
          </Text>
        </TouchableOpacity>
        <TouchableOpacity hitSlop={10} onPress={() => router.push('/settings')}>
          <Ionicons name="settings-outline" size={22} color={theme.iconColor} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollWrapper}
        refreshControl={
          <RefreshControl 
            refreshing={loading} 
            onRefresh={() => fetchWeatherAndLocation(false)} 
            tintColor={theme.iconColor} 
          />
        }
      >
        {loading && !weatherData ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="small" color={theme.iconColor} />
            <Text style={[styles.loadingText, { color: theme.textMuted, fontFamily: isMono }]}>
              {loadingMsg}
            </Text>
          </View>
        ) : (
          <View style={styles.mainContent}>
            <View style={styles.headlineContainer}>
              <Text style={[styles.introText, { color: theme.textSecondary, fontFamily: isMono }]}>
                {headline.top}
              </Text>
              <Text style={[styles.boldHeadline, { color: theme.text, fontFamily: isMonoBold }]}>
                {headline.bold}
              </Text>
              <Text style={[styles.introText, { color: theme.textSecondary, fontFamily: isMono }]}>
                {headline.bottom}
              </Text>
              
              <Text style={[styles.subDescription, { color: theme.textMuted, fontFamily: isMono }]}>
                It will be {conditionText}.
              </Text>
            </View>

            <View style={styles.bottomSection}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.sectionHeader, { color: theme.textDim, fontFamily: isMono }]}>
                  {showWeekly ? "-- UPCOMING DAYS --" : "-- TODAY'S BREAKDOWN --"}
                </Text>
                <TouchableOpacity onPress={() => setShowWeekly(!showWeekly)}>
                  <Text style={[styles.toggleButtonText, { color: theme.textMuted, fontFamily: isMono }]}>
                    {showWeekly ? "[today]" : "[+ weekly]"}
                  </Text>
                </TouchableOpacity>
              </View>

              {showWeekly ? (
                <View style={styles.tableContainer}>
                  {weatherData?.forecast?.slice(1).map((item, index) => (
                    <View key={index} style={styles.row}>
                      <Text style={[styles.rowLabel, { color: theme.textSecondary, fontFamily: isMono }]}>
                        {item.dayLabel}
                      </Text>
                      <Text style={[styles.rowVal, { color: theme.text, fontFamily: isMono }]}>
                        {formatTemp(item.maxTemp, false)} / {formatTemp(item.minTemp, false)}
                      </Text>
                      <Text style={[styles.rowSub, { color: theme.textMuted, fontFamily: isMono }]} numberOfLines={1}>
                        {lazyConditionsMap[item.code] || "uncertain"}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.tableContainer}>
                  <View style={styles.row}>
                    <Text style={[styles.rowLabel, { color: theme.textSecondary, fontFamily: isMono }]}>
                      Morning
                    </Text>
                    <Text style={[styles.rowVal, { color: theme.text, fontFamily: isMono }]}>
                      {weatherData?.temp != null ? formatTemp(weatherData.temp - 2) : '--'}
                    </Text>
                    <Text style={[styles.rowIcon, { color: theme.textMuted }]}>☼</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={[styles.rowLabel, { color: theme.textSecondary, fontFamily: isMono }]}>
                      Noon
                    </Text>
                    <Text style={[styles.rowVal, { color: theme.text, fontFamily: isMono }]}>
                      {weatherData?.temp != null ? formatTemp(weatherData.temp) : '--'}
                    </Text>
                    <Text style={[styles.rowIcon, { color: theme.textMuted }]}>☁</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={[styles.rowLabel, { color: theme.textSecondary, fontFamily: isMono }]}>
                      Evening
                    </Text>
                    <Text style={[styles.rowVal, { color: theme.text, fontFamily: isMono }]}>
                      {weatherData?.temp != null ? formatTemp(weatherData.temp - 1) : '--'}
                    </Text>
                    <Text style={[styles.rowIcon, { color: theme.textMuted }]}>☁</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={[styles.rowLabel, { color: theme.textSecondary, fontFamily: isMono }]}>
                      Night
                    </Text>
                    <Text style={[styles.rowVal, { color: theme.text, fontFamily: isMono }]}>
                      {weatherData?.temp != null ? formatTemp(weatherData.temp - 3) : '--'}
                    </Text>
                    <Text style={[styles.rowIcon, { color: theme.textMuted }]}>☁</Text>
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
  container: { flex: 1, paddingHorizontal: 24 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 },
  locationName: { fontSize: 14, letterSpacing: 1 },
  scrollWrapper: { flexGrow: 1, justifyContent: 'space-between' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, minHeight: 300 },
  loadingText: { fontSize: 14, textAlign: 'center' },
  mainContent: { flex: 1, justifyContent: 'space-between', paddingBottom: 24 },
  headlineContainer: { marginTop: 20 },
  introText: { fontSize: 26, fontWeight: '400' },
  boldHeadline: { fontSize: 28, fontWeight: 'bold', marginVertical: 4, letterSpacing: 0.5 },
  subDescription: { fontSize: 22, marginTop: 24 },
  bottomSection: { marginTop: 40, marginBottom: 10 },
  tableHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionHeader: { fontSize: 11, letterSpacing: 1 },
  toggleButtonText: { fontSize: 11 },
  tableContainer: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2 },
  rowLabel: { fontSize: 15, width: 90 },
  rowVal: { fontSize: 15, width: 95 },
  rowIcon: { fontSize: 15 },
  rowSub: { fontSize: 13, flex: 1 }
});
