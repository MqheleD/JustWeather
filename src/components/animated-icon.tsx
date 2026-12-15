import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const INITIAL_SCALE_FACTOR = Dimensions.get('screen').height / 90;
const DURATION = 600;

export function AnimatedSplashOverlay() {
  const [visible, setVisible] = useState(true);
  const opacity = useSharedValue(1);
  const hasLaidOut = useRef(false);
  const hasLoadedImage = useRef(false);
  const hasStartedHide = useRef(false);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const startHideSequence = useCallback(() => {
    if (hasStartedHide.current) return;
    hasStartedHide.current = true;

    SplashScreen.hideAsync()
      .catch(() => {})
      .finally(() => {
        opacity.value = withTiming(
          0,
          {
            duration: DURATION,
            easing: Easing.out(Easing.cubic),
          },
          () => {
            'worklet';
            scheduleOnRN(setVisible, false);
          }
        );
      });
  }, [opacity]);

  const tryStartHide = useCallback(() => {
    if (hasLaidOut.current && hasLoadedImage.current) {
      startHideSequence();
    }
  }, [startHideSequence]);

  useEffect(() => {
    const fallbackTimer = setTimeout(() => {
      startHideSequence();
    }, 500);

    return () => clearTimeout(fallbackTimer);
  }, [startHideSequence]);

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      onLayout={() => {
        hasLaidOut.current = true;
        tryStartHide();
      }}
      style={[styles.splashOverlay, animatedStyle]}>
      <Image
        style={styles.splashImage}
        source={require('@/assets/images/icon.png')}
        contentFit="contain"
        transition={0}
        onLoadEnd={() => {
          hasLoadedImage.current = true;
          tryStartHide();
        }}
      />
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
    width: 90,
    height: 90,
  },
  splashImage: {
    width: 128,
    height: 128,
  },
  background: {
    borderRadius: 40,
    backgroundColor: '#080808',
    width: 128,
    height: 128,
    position: 'absolute',
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
