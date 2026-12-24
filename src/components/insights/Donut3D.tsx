import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { AppText } from '@/components/ui/AppText';
import { shade } from '@/utils/color';
import { useRise } from './useRise';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface Donut3DProps {
  segments: DonutSegment[];
  centerLabel: string;
  centerCaption: string;
  accessibilityLabel: string;
  animationKey: string;
  trackColor: string;
}

const W = 220;
const H = 150;
const CX = 110;
const CY = 68;
const RX = 78;
const RY = 44;
const STROKE = 24;
const DEPTH = 12;

function point(angle: number) {
  return { x: CX + RX * Math.cos(angle), y: CY + RY * Math.sin(angle) };
}

function arc(start: number, end: number) {
  const a = point(start);
  const b = point(end);
  const large = end - start > Math.PI ? 1 : 0;
  return `M ${a.x} ${a.y} A ${RX} ${RY} 0 ${large} 1 ${b.x} ${b.y}`;
}

/** Tilted 3D ring: stacked, darkened copies create the thickness, a lit top face sits above. */
export function Donut3D({
  segments,
  centerLabel,
  centerCaption,
  accessibilityLabel,
  animationKey,
  trackColor,
}: Donut3DProps) {
  const rise = useRise(animationKey, 800);
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const gap = total > 0 && segments.filter((s) => s.value > 0).length > 1 ? 0.05 : 0;
  const sweepTotal = Math.PI * 2 * rise;

  let cursor = -Math.PI / 2;
  const arcs = segments
    .filter((segment) => segment.value > 0)
    .map((segment) => {
      const span = (segment.value / total) * sweepTotal;
      const start = cursor + gap / 2;
      const end = Math.max(start + 0.001, cursor + span - gap / 2);
      cursor += span;
      return { ...segment, start, end };
    });

  const layers = Array.from({ length: DEPTH + 1 }, (_, index) => DEPTH - index);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ width: '100%', maxWidth: 300, alignSelf: 'center', aspectRatio: W / H }}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
        {layers.map((offset) => (
          <G key={offset} transform={`translate(0 ${offset})`}>
            {total === 0 ? (
              <Path
                d={`${arc(-Math.PI / 2, Math.PI / 2 - 0.001)} ${arc(Math.PI / 2, (3 * Math.PI) / 2 - 0.001)}`}
                stroke={offset === 0 ? trackColor : shade(trackColor, -0.35)}
                strokeWidth={STROKE}
                fill="none"
              />
            ) : (
              arcs.map((item) => {
                const span = item.end - item.start;
                const faceColor = offset === 0 ? shade(item.color, 0.08) : shade(item.color, -0.38);
                return span > Math.PI * 1.98 ? (
                  <Path
                    key={item.label}
                    d={`${arc(item.start, item.start + Math.PI)} ${arc(item.start + Math.PI, item.start + Math.PI * 2 - 0.001)}`}
                    stroke={faceColor}
                    strokeWidth={STROKE}
                    fill="none"
                  />
                ) : (
                  <Path
                    key={item.label}
                    d={arc(item.start, item.end)}
                    stroke={faceColor}
                    strokeWidth={STROKE}
                    strokeLinecap="butt"
                    fill="none"
                  />
                );
              })
            )}
          </G>
        ))}
      </Svg>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${((CY - 14) / H) * 100}%`,
          alignItems: 'center',
        }}
      >
        <AppText style={{ fontSize: 22, fontWeight: '700', letterSpacing: -0.4 }}>
          {centerLabel}
        </AppText>
        <AppText tone="muted" style={{ fontSize: 12 }}>
          {centerCaption}
        </AppText>
      </View>
    </View>
  );
}
