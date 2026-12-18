import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { C } from './ui';

export function Countdown({ until }: { until: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((until - now) / 1000));
  return <Text style={{ fontSize: 28, fontWeight: '800', color: C.primary, fontVariant: ['tabular-nums'] }}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</Text>;
}
