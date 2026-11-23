import React, { useState, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { WidgetPreview } from 'react-native-android-widget';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTheme } from '@/hooks/use-theme';
import { HelloWidget } from '../../widgets/HelloWidget';

const WIDGET_SYNC_KEY = '@lazy_weather_sync';

export default function HelloWidgetPreviewScreen() {
  const theme = useTheme();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    async function loadWidgetData() {
      try {
        const raw = await AsyncStorage.getItem(WIDGET_SYNC_KEY);
        if (raw) {
          setData(JSON.parse(raw));
        }
      } catch (err) {
        console.log('Error reading widget preview data:', err);
      }
    }
    loadWidgetData();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <WidgetPreview
        renderWidget={() => (
          <HelloWidget
            city={data?.city}
            todayTemp={data?.todayTemp}
            yesterdayTemp={data?.yesterdayTemp}
            condition={data?.condition}
            wind={data?.wind}
            morningTemp={data?.morningTemp}
            noonTemp={data?.noonTemp}
          />
        )}
        width={320}
        height={200}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
