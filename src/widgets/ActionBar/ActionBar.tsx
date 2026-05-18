import { useEffect, useRef } from 'react';
import { View, Pressable, Text, StyleSheet, Animated, Easing } from 'react-native';
import { FC } from '@shared/config';
import { CameraIcon, MicIcon } from '@shared/ui';

type Props = {
  onAnotar: () => void;
  onPhoto: () => void;
};

export function ActionBar({ onAnotar, onPhoto }: Props) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.08] });

  return (
    <View style={styles.bar}>
      <Pressable onPress={onPhoto} style={styles.photoBtn}>
        <CameraIcon size={22} color={FC.inkSoft} />
        <Text style={styles.photoLabel}>FOTO</Text>
      </Pressable>

      <View style={styles.micWrap}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pulseRing,
            { opacity: ringOpacity, transform: [{ scale: ringScale }] },
          ]}
        />
        <Pressable onPress={onAnotar} style={styles.micBtn}>
          <MicIcon size={28} color="#fff" />
          <Text style={styles.micLabel}>HABLAR</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    bottom: 14,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    gap: 20,
  },
  photoBtn: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderWidth: 1.5,
    borderColor: FC.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    shadowColor: '#000',
    shadowOpacity: 0.09,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  photoLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: FC.inkSoft,
    letterSpacing: 0.3,
  },
  micWrap: {
    width: 74,
    height: 74,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 94,
    height: 94,
    borderRadius: 47,
    borderWidth: 2,
    borderColor: FC.orange,
  },
  micBtn: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: FC.orange,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: FC.orange,
    shadowOpacity: 0.55,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  micLabel: {
    fontSize: 8.5,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 0.5,
    marginTop: 2,
  },
});
