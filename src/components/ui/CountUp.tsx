import React, { useEffect, useState } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Motion } from '@/constants/theme';

interface CountUpProps {
  value: number;
  duration?: number;
  delay?: number;
  prefix?: string;
  suffix?: string;
  style?: StyleProp<TextStyle>;
}

/**
 * Counts smoothly up from 0 (or previous value) using expo ease-out,
 * matching Corbel's calm tabular-nums counters. Respects reduce-motion.
 */
export function CountUp({
  value,
  duration = Motion.countDuration,
  delay = 0,
  prefix = '',
  suffix = '',
  style,
}: CountUpProps) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(reduceMotion ? value : 0);
  const fromRef = React.useRef(0);

  useEffect(() => {
    const target = Number.isFinite(value) ? value : 0;
    if (reduceMotion || duration <= 0) {
      fromRef.current = target;
      setDisplay(target);
      return;
    }

    const startValue = fromRef.current;
    let rafId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let startTime: number | null = null;

    const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = easeOutExpo(progress);
      const current = Math.round(startValue + (target - startValue) * eased);
      setDisplay(current);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        fromRef.current = target;
        setDisplay(target);
      }
    };

    if (delay > 0) {
      timerId = setTimeout(() => {
        rafId = requestAnimationFrame(tick);
      }, delay);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      if (timerId) clearTimeout(timerId);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [delay, duration, reduceMotion, value]);

  return (
    <Text style={[{ fontVariant: ['tabular-nums'] }, style]}>
      {prefix}
      {display}
      {suffix}
    </Text>
  );
}
