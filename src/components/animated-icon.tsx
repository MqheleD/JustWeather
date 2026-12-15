import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useSettings } from '@/context/settings-context';
import { useTheme } from '@/hooks/use-theme';

const INITIAL_SCALE_FACTOR = Dimensions.get('screen').height / 90;
const DURATION = 600;
const SPLASH_PAUSE_MS = 2000;
const MONO_FONT = Platform.OS === 'ios' ? 'Courier' : 'monospace';

export function AnimatedSplashOverlay() {
  const insets = useSafeAreaInsets();
  const { resolvedTheme, isLoaded } = useSettings();
  const theme = useTheme();
  const [visible, setVisible] = useState(true);
  const opacity = useSharedValue(1);
  const footerOpacity = useSharedValue(0);
  const hasLaidOut = useRef(false);
  const hasLoadedImage = useRef(false);
  const hasStartedHide = useRef(false);
  const isLoadedRef = useRef(isLoaded);
  isLoadedRef.current = isLoaded;

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const footerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: footerOpacity.value,
  }));

  const startHideSequence = useCallback(() => {
    if (hasStartedHide.current) return;
    hasStartedHide.current = true;

    SplashScreen.hideAsync()
      .catch(() => {})
      .finally(() => {
        footerOpacity.value = withTiming(1, {
          duration: 300,
          easing: Easing.out(Easing.cubic),
        });
        opacity.value = withDelay(
          SPLASH_PAUSE_MS,
          withTiming(
            0,
            {
              duration: DURATION,
              easing: Easing.out(Easing.cubic),
            },
            () => {
              'worklet';
              scheduleOnRN(setVisible, false);
            }
          )
        );
      });
  }, [footerOpacity, opacity]);

  const tryStartHide = useCallback(() => {
    if (hasLaidOut.current && hasLoadedImage.current && isLoadedRef.current) {
      startHideSequence();
    }
  }, [startHideSequence]);

  useEffect(() => {
    if (isLoaded) {
      tryStartHide();
    }
  }, [isLoaded, tryStartHide]);

  useEffect(() => {
    const fallbackTimer = setTimeout(() => {
      startHideSequence();
    }, 500);

    return () => clearTimeout(fallbackTimer);
  }, [startHideSequence]);

  if (!visible) return null;

  const splashSource =
    resolvedTheme === 'dark'
      ? require('@/assets/images/adaptive-icon3.png')
      : require('@/assets/images/splash-icon-light.png');

  return (
    <Animated.View
      pointerEvents="none"
      onLayout={() => {
        hasLaidOut.current = true;
        tryStartHide();
      }}
      style={[
        styles.splashOverlay,
        { backgroundColor: theme.background },
        animatedStyle,
      ]}>
      <View style={styles.centerStage}>
        <Image
          style={styles.splashImage}
          source={splashSource}
          contentFit="contain"
          transition={0}
          onLoadEnd={() => {
            hasLoadedImage.current = true;
            tryStartHide();
          }}
        />
      </View>

      <Animated.View
        style={[
          styles.footer,
          { bottom: Math.max(insets.bottom, 16) + 24 },
          footerAnimatedStyle,
        ]}>
        <Text style={[styles.footerPrefix, { color: theme.textMuted }]}>from</Text>
        <Text style={[styles.footerBrand, { color: theme.text }]}>MQHELED</Text>
      </Animated.View>
    </Animated.View>
  );
}

const keyframe = new Keyframe({
  0: {
    transform: [{ scale: INITIAL_SCALE_FACTOR }],
  },
  100: {
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
});

const logoKeyframe = new Keyframe({
  0: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
  },
  40: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
    easing: Easing.elastic(0.7),
  },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
});

export function AnimatedIcon() {
  return (
    <View style={styles.iconContainer}>
      <Animated.View
        entering={keyframe.duration(DURATION)}
        style={styles.background}
      />

      <Animated.View
        style={styles.imageContainer}
        entering={logoKeyframe.duration(DURATION)}>
        <Image
          style={styles.image}
          source={require('@/assets/images/android-icon-foreground.png')}
          contentFit="contain"
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 128,
    height: 128,
    zIndex: 100,
  },
  image: {
height: 120,
width: 120
  },
  splashImage: {
    width: 128,
    height: 128,
  },
  background: {
    borderRadius: 40,
    backgroundColor: '#000',
height: 90,
width: 90,
    position: 'absolute',
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  centerStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  footerPrefix: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    letterSpacing: 0.8,
  },
  footerBrand: {
    fontFamily: MONO_FONT,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginTop: 2,
  },
});
