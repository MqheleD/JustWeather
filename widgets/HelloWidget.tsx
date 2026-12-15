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
  morningIcon?: string;
  noonIcon?: string;
  isDark?: boolean;
}

export function HelloWidget({
  city = 'CURRENT LOCATION',
  todayTemp = '22°C',
  yesterdayTemp = '18°C',
  condition = 'clear skies',
  wind = '19 km/h',
  morningTemp = '20°C',
  noonTemp = '24°C',
  morningIcon = '☼',
  noonIcon = '☁',
  isDark = true,
}: HelloWidgetProps) {
  const palette = isDark
    ? ({
        bg: '#121214',
        border: '#282828',
        text: '#ffffff',
        muted: '#888888',
        buttonBg: '#1e1e22',
        buttonBorder: '#3a3a40',
        buttonText: '#cccccc',
      } as const)
    : ({
        bg: '#f7f7f9',
        border: '#e2e2e7',
        text: '#000000',
        muted: '#60646C',
        buttonBg: '#efeff2',
        buttonBorder: '#d4d4dc',
        buttonText: '#333333',
      } as const);

  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: palette.bg,
        borderColor: palette.border,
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
              color: palette.muted,
              letterSpacing: 1,
            }}
          />
        </FlexWidget>

        {/* Refresh Button */}
        <FlexWidget
          style={{
            backgroundColor: palette.buttonBg,
            borderColor: palette.buttonBorder,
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
              color: palette.buttonText,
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
          color: palette.text,
          marginTop: 2,
        }}
      />

      {/* Detail: Wind & Conditions */}
      <TextWidget
        text={`Wind: ${wind}  |  Conditions: ${condition}`}
        style={{
          fontSize: 11,
          fontFamily: 'monospace',
          color: palette.muted,
          marginTop: 2,
          marginBottom: 6,
        }}
      />

      {/* Divider */}
      <FlexWidget
        style={{
          height: 1,
          width: 'match_parent',
          backgroundColor: palette.border,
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
              color: palette.muted,
            }}
          />
          <TextWidget
            text={morningTemp}
            style={{
              width: 80,
              fontSize: 12,
              fontFamily: 'monospace',
              color: palette.text,
            }}
          />
          <TextWidget
            text={morningIcon}
            style={{
              fontSize: 13,
              color: palette.muted,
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
              color: palette.muted,
            }}
          />
          <TextWidget
            text={noonTemp}
            style={{
              width: 80,
              fontSize: 12,
              fontFamily: 'monospace',
              color: palette.text,
            }}
          />
          <TextWidget
            text={noonIcon}
            style={{
              fontSize: 13,
              color: palette.muted,
            }}
          />
        </FlexWidget>
      </FlexWidget>
    </FlexWidget>
  );
}
