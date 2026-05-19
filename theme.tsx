// UniBooks — Theme centralizzato Apple-style
import * as Haptics from 'expo-haptics';
import { useRef } from 'react';
import { Animated, Pressable } from 'react-native';

export const colors = {
  primary:           '#1565C0',
  primaryLight:      '#1976D2',
  primaryUltraLight: '#E8F0FE',
  background:        '#F2F2F7',
  backgroundDark:    '#1C1C1E',
  surface:           '#FFFFFF',
  surfaceDark:       '#2C2C2E',
  surfaceElevated:   '#FFFFFF',
  textPrimary:       '#000000',
  textSecondary:     '#6E6E73',
  textTertiary:      '#AEAEB2',
  textPrimaryDark:   '#FFFFFF',
  textSecondaryDark: '#8E8E93',
  divider:           'rgba(60,60,67,0.18)',
  dividerDark:       'rgba(84,84,88,0.65)',
  danger:            '#FF3B30',
  success:           '#34C759',
  warning:           '#FF9500',
  tabActive:         '#1565C0',
  tabInactive:       '#8E8E93',
  tabBarBg:          'rgba(255,255,255,0.92)',
};

export const spacing = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xl2: 24, xl3: 32, xl4: 40, xl5: 48,
};

export const radius = {
  sm: 8, md: 12, lg: 16, xl: 20, card: 18, pill: 999,
};

export const shadows = {
  sm: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  md: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4 },
  lg: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.10, shadowRadius: 16, elevation: 8 },
};

export const fs = {
  xs:   11,
  sm:   13,
  base: 14,
  md:   15,
  lg:   16,
  xl:   18,
  xl2:  19,
  xl3:  20,
  xl4:  21,
  xl5:  23,
  xl6:  25,
  xl7:  28,
  xl8:  30,
  xl9:  35,
};

export const fw = {
  regular:  '400' as const,
  medium:   '500' as const,
  semibold: '600' as const,
  bold:     '700' as const,
};

export function InteractiveButton({ onPress, style, children, disabled, ...props }: any) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (disabled) return;
    Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  };

  const handlePress = () => {
    if (disabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (onPress) setTimeout(() => onPress(), 60);
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      disabled={disabled}
      {...props}
    >
      <Animated.View style={[style, { transform: [{ scale }], opacity: disabled ? 0.45 : 1 }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
