'use no memo';
import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

export interface HelloWidgetProps {
  city?: string;
  todayTemp?: string;
  yesterdayTemp?: string;
  condition?: string;
  wind?: string;
  morningTemp?: string;
  noonTemp?: string;
}

export function HelloWidget({
  city = 'CURRENT LOCATION',
  todayTemp = '22°C',
  yesterdayTemp = '18°C',
  condition = 'clear skies',
  wind = '19 km/h',
  morningTemp = '20°C',
  noonTemp = '24°C',
}: HelloWidgetProps) {
  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#121214',
        borderColor: '#282828',
        borderWidth: 1,
        borderRadius: 16,
        padding: 14,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
      clickAction="OPEN_APP"
      accessibilityLabel="JustWeather widget"
    >
      {/* Header Row: Location & Refresh Button */}
      <FlexWidget
        style={{
          width: 'match_parent',
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 2,
        }}
      >
        <FlexWidget style={{ flex: 1 }}>
          <TextWidget
            text={`*${city}*`}
            truncate="END"
            maxLines={1}
            style={{
              fontSize: 11,
              fontFamily: 'monospace',
              color: '#888888',
              letterSpacing: 1,
            }}
          />
        </FlexWidget>

        {/* Refresh Button */}
        <FlexWidget
          style={{
            backgroundColor: '#1e1e22',
            borderColor: '#3a3a40',
            borderWidth: 1,
            borderRadius: 6,
            paddingHorizontal: 8,
            paddingVertical: 2,
            marginLeft: 8,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          clickAction="REFRESH"
          accessibilityLabel="Refresh weather"
        >
          <TextWidget
            text="↻ refresh"
            style={{
              fontSize: 10,
              fontFamily: 'monospace',
              color: '#cccccc',
            }}
          />
        </FlexWidget>
      </FlexWidget>

      {/* Headline: Today's vs Yesterday's temp */}
      <TextWidget
        text={`Today: ${todayTemp} (yesterday was ${yesterdayTemp})`}
        style={{
          fontSize: 13,
          fontFamily: 'monospace',
          fontWeight: 'bold',
          color: '#ffffff',
          marginTop: 2,
        }}
      />

      {/* Detail: Wind & Conditions */}
      <TextWidget
        text={`Wind: ${wind}  |  Conditions: ${condition}`}
        style={{
          fontSize: 11,
          fontFamily: 'monospace',
          color: '#888888',
          marginTop: 2,
          marginBottom: 6,
        }}
      />

      {/* Divider */}
      <FlexWidget
        style={{
          height: 1,
          width: 'match_parent',
          backgroundColor: '#282828',
          marginBottom: 6,
        }}
      />

      {/* Forecast breakdown table */}
      <FlexWidget
        style={{
          width: 'match_parent',
          flexDirection: 'column',
        }}
      >
        {/* Morning row */}
        <FlexWidget
          style={{
            width: 'match_parent',
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: 3,
          }}
        >
          <TextWidget
            text="Morning"
            style={{
              width: 85,
              fontSize: 12,
              fontFamily: 'monospace',
              color: '#888888',
            }}
          />
          <TextWidget
            text={morningTemp}
            style={{
              width: 80,
              fontSize: 12,
              fontFamily: 'monospace',
              color: '#ffffff',
            }}
          />
          <TextWidget
            text="☼"
            style={{
              fontSize: 13,
              color: '#888888',
            }}
          />
        </FlexWidget>

        {/* Noon row */}
        <FlexWidget
          style={{
            width: 'match_parent',
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <TextWidget
            text="Noon"
            style={{
              width: 85,
              fontSize: 12,
              fontFamily: 'monospace',
              color: '#888888',
            }}
          />
          <TextWidget
            text={noonTemp}
            style={{
              width: 80,
              fontSize: 12,
              fontFamily: 'monospace',
              color: '#ffffff',
            }}
          />
          <TextWidget
            text="☁"
            style={{
              fontSize: 13,
              color: '#888888',
            }}
          />
        </FlexWidget>
      </FlexWidget>
    </FlexWidget>
  );
}
