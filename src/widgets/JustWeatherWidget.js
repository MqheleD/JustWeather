//Widget
import { Text, VStack } from '@expo/ui/swift-ui';
import { createWidget } from 'expo-widgets';

const JustWeatherWidget = (props) => {
  'widget'; // Marks this function as a native-backed widget tree

  return (
    <VStack style={{ backgroundColor: '#000000', padding: 16 }}>
      <Text style={{ color: '#888888', fontSize: 12 }}>
        *{props.city || "SOMEWHERE"}*
      </Text>
      <Text style={{ color: '#ffffff', fontSize: 28, fontWeight: 'bold' }}>
        {props.temp ? `${props.temp}°C` : "--°C"}
      </Text>
      <Text style={{ color: '#555555', fontSize: 14 }}>
        It will be {props.condition || "weathering"}.
      </Text>
    </VStack>
  );
};

export default createWidget('JustWeatherWidget', JustWeatherWidget, {
  storageKey: '@lazy_weather_sync',
});