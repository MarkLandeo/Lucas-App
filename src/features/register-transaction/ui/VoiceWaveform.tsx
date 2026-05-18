import { useEffect, useRef } from 'react';
import { Animated, View, Easing, StyleSheet } from 'react-native';

const BARS = [
  { dur: 480, delay: 0 },
  { dur: 600, delay: 70 },
  { dur: 440, delay: 140 },
  { dur: 680, delay: 210 },
  { dur: 520, delay: 280 },
  { dur: 640, delay: 350 },
  { dur: 500, delay: 420 },
];

export function VoiceWaveform() {
  const anims = useRef(BARS.map(() => new Animated.Value(0.15))).current;

  useEffect(() => {
    const loops = anims.map((val, i) => {
      const cfg = BARS[i];
      return Animated.loop(
        Animated.sequence([
          Animated.delay(cfg.delay),
          Animated.timing(val, {
            toValue: 1,
            duration: cfg.dur,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0.15,
            duration: cfg.dur,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
    });
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [anims]);

  return (
    <View style={styles.container}>
      {anims.map((val, i) => (
        <Animated.View
          key={i}
          style={[styles.bar, { transform: [{ scaleY: val }] }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
  },
  bar: {
    width: 4,
    height: 34,
    backgroundColor: '#fff',
    borderRadius: 2,
  },
});
