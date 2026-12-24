import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeColors } from '@/theme/useThemeColors';

export function PastelMeshBackdrop() {
  const { mode } = useThemeColors();

  if (mode === 'dark') {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <LinearGradient
          colors={['#171422', '#0D0C12', '#13111B']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={['rgba(245, 197, 24, 0.10)', 'rgba(245, 197, 24, 0)']}
          start={{ x: 0.85, y: 0 }}
          end={{ x: 0.25, y: 0.45 }}
          style={styles.topLeftBlob}
        />
        <LinearGradient
          colors={['rgba(169, 139, 245, 0.08)', 'rgba(169, 139, 245, 0)']}
          start={{ x: 0.1, y: 0.8 }}
          end={{ x: 0.8, y: 0.3 }}
          style={styles.bottomLeftBlob}
        />
      </View>
    );
  }

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={['#F8FBFF', '#FDFCFE', '#FFFDF7']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['rgba(216, 246, 238, 0.55)', 'rgba(216, 246, 238, 0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 0.6 }}
        style={styles.topLeftBlob}
      />
      <LinearGradient
        colors={['rgba(235, 226, 255, 0.65)', 'rgba(235, 226, 255, 0)']}
        start={{ x: 1, y: 0.15 }}
        end={{ x: 0.2, y: 0.8 }}
        style={styles.rightBlob}
      />
      <LinearGradient
        colors={['rgba(255, 244, 214, 0.55)', 'rgba(255, 244, 214, 0)']}
        start={{ x: 0.2, y: 1 }}
        end={{ x: 0.8, y: 0.2 }}
        style={styles.bottomLeftBlob}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  topLeftBlob: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '75%',
    height: '45%',
  },
  rightBlob: {
    position: 'absolute',
    top: '15%',
    right: 0,
    width: '75%',
    height: '55%',
  },
  bottomLeftBlob: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '80%',
    height: '40%',
  },
});
