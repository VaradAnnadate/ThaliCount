export const Colors = {
  primary: '#1F7A4D',
  primaryLight: '#E6F3EC',
  primaryPressed: '#18613D',
  background: '#FAF8F3',
  card: '#FFFFFF',
  text: '#1C1C1A',
  secondary: '#6B6A64',
  border: '#E5E1D8',
  notComing: '#B3261E',
  notComingLight: '#FCE8E6',
  noReply: '#8A5A00',
  noReplyLight: '#FDF3DC',
  white: '#FFFFFF',
  dangerBorder: '#E8B4B0',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const Typography = {
  title: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  day: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    color: Colors.text,
  },
  bodyMedium: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  caption: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: Colors.secondary,
  },
  kitchenCount: {
    fontSize: 64,
    fontWeight: '700' as const,
    color: Colors.primary,
    lineHeight: 72,
  },
} as const;

export const MIN_TOUCH_TARGET = 52;
