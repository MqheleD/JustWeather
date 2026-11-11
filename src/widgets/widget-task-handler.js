import React from 'react';
import { WeatherWidget } from './WeatherWidget';
import AsyncStorage from '@react-native-async-storage/async-storage'

const WIDGET_SYNC_KEY = '@lazy_weather_sync';

export async function widgetTaskHandler(props) {
  const widgetAction = props.widgetAction;

  if (widgetAction === 'WIDGET_ADDED' || widgetAction === 'WIDGET_UPDATE' || widgetAction === 'WIDGET_DELETED') {
    try {
      // Pull the latest synced weather state saved from your Homescreen
      const savedData = await AsyncStorage.getItem(WIDGET_SYNC_KEY);
      const parsed = savedData ? JSON.parse(savedData) : { temp: '--', city: 'SOMEWHERE', condition: 'weathering' };

      props.render(
        <WeatherWidget 
          temp={parsed.temp} 
          city={parsed.city} 
          condition={parsed.condition} 
        />
      );
    } catch (e) {
      props.render(
        <WeatherWidget temp="--" city="ERROR" condition="uncertain" />
      );
    }
  }
}