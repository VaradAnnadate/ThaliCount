import { SymbolView } from 'expo-symbols';
import type { AndroidSymbol } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { Colors } from '@/constants/theme';

interface AppIconProps {
  name: AndroidSymbol;
  size?: number;
  color?: ColorValue;
}

export function AppIcon({ name, size = 20, color = Colors.text }: AppIconProps) {
  return (
    <SymbolView
      name={{ android: name, web: name }}
      size={size}
      tintColor={color}
      style={{ width: size, height: size }}
    />
  );
}
