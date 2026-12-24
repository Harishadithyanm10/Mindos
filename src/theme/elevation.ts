import type { ViewStyle } from 'react-native';

/** Layered shadows give cards real depth. Colour comes from the caller so shadows can tint. */
export const elevation = {
  none: {} as ViewStyle,
  raised: {
    shadowColor: '#0B0B30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
  } as ViewStyle,
  floating: {
    shadowColor: '#0B0B30',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 10,
  } as ViewStyle,
  glow: (color: string): ViewStyle => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  }),
};
