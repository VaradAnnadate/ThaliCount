import { Platform } from 'react-native';
import { Easing } from 'react-native-reanimated';

export const Colors = {
  // Corbel-inspired monochrome palette (light theme only)
  background: '#EFEFED',
  card: '#FCFCFB',
  cardMuted: '#E6E6E3',
  rim: '#FFFFFF',
  ink: '#121212',
  onInk: '#F6F6F4',
  onInkMuted: 'rgba(246, 246, 244, 0.72)',
  onInkHairline: 'rgba(246, 246, 244, 0.16)',
  onInkWell: 'rgba(246, 246, 244, 0.12)',

  // Text hierarchy
  text: '#121212',
  muted: '#4F4F4C',
  faint: '#636360',

  // Surfaces & borders
  well: 'rgba(17, 17, 17, 0.06)',
  hairline: 'rgba(17, 17, 17, 0.09)',
  hatchStroke: 'rgba(18, 18, 18, 0.24)',
  hatchBg: 'rgba(18, 18, 18, 0.04)',

  // Semantic statuses (always paired with dot/icon + word)
  coming: '#22735C',
  comingBg: '#D5EEE4',
  notComing: '#B1412A',
  notComingBg: '#F8E1DA',
  noReply: '#85580A',
  noReplyBg: '#F5EAD2',

  // Compatibility aliases
  primary: '#121212',
  primaryLight: 'rgba(17, 17, 17, 0.06)',
  secondary: '#4F4F4C',
  border: 'rgba(17, 17, 17, 0.09)',
  white: '#FCFCFB',
} as const;

export const Fonts = {
  medium: 'Urbanist_500Medium',
  semiBold: 'Urbanist_600SemiBold',
  bold: 'Urbanist_700Bold',
} as const;

/**
 * Strict 8-point spatial grid.
 * `xs` (4) is reserved strictly for tight optical micro-gaps inside badges/pairs.
 */
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  gap: 16,
  cardPad: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
} as const;

export const Radius = {
  sm: 8,
  inner: 16,
  card: 24,
  pill: 999,
} as const;

export const Typography = {
  // Primary hierarchy
  screenTitle: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.6,
    color: Colors.ink,
  },
  heroNumber: {
    fontFamily: Fonts.bold,
    fontSize: 64,
    lineHeight: 72,
    letterSpacing: -2.4,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
    color: Colors.onInk,
  },
  bigNumber: {
    fontFamily: Fonts.bold,
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
    color: Colors.ink,
  },
  day: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: Colors.ink,
  },
  // Secondary hierarchy
  sectionLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
    color: Colors.faint,
  },
  cardTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.2,
    color: Colors.ink,
  },
  body: {
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.ink,
  },
  bodySemi: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.ink,
  },
  // Tertiary hierarchy
  label: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 16,
    color: Colors.faint,
  },
  labelSemi: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    lineHeight: 16,
    color: Colors.muted,
  },
} as const;

export const MIN_TOUCH_TARGET = 48; // 6 × 8pt

export const Shadows = {
  card: Platform.select({
    android: {
      elevation: 3,
      shadowColor: '#000000',
    },
    default: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.06,
      shadowRadius: 16,
    },
  }),
  floating: Platform.select({
    android: {
      elevation: 8,
      shadowColor: '#000000',
    },
    default: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.24,
      shadowRadius: 24,
    },
  }),
};

export const Motion = {
  expo: Easing.bezier(0.16, 1, 0.3, 1),
  enterDuration: 600,
  stagger: 70,
  enterOffset: 24,
  countDuration: 1200,
  chartDuration: 1100,
  pressScale: 0.97,
  pressDuration: 110,
  segDuration: 280,
} as const;
