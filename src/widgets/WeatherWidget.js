import React from 'react';
import { Text, FlexWidget } from 'react-native-android-widget';

export function WeatherWidget({ temp, city, condition }) {
  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#000000',
        padding: 16,
        justifyContent: 'space-between',
        flexDirection: 'column',
      }}
    >
      {/* Location Header */}
      <Text
        style={{
          color: '#888888',
          fontSize: 12,
          fontFamily: 'monospace',
        }}
      >
        *{city || "SOMEWHERE"}*
      </Text>

      {/* Main Temp */}
      <Text
        style={{
          color: '#ffffff',
          fontSize: 32,
          fontWeight: 'bold',
          fontFamily: 'monospace',
          marginVertical: 4,
        }}
      >
        {temp ? `${temp}°C` : "--°C"}
      </Text>

      {/* Lazy Condition Description */}
      <Text
        style={{
          color: '#555555',
          fontSize: 13,
          fontFamily: 'monospace',
        }}
      >
        It will be {condition || "weathering"}.
      </Text>
    </FlexWidget>
  );
}