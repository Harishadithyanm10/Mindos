import { View } from 'react-native';
import Svg, { Defs, G, Line, LinearGradient, Polygon, Stop, Text as SvgText } from 'react-native-svg';
import { useThemeColors } from '@/theme/useThemeColors';
import { shade } from '@/utils/color';
import { useRise } from './useRise';

export interface Bar3DDatum {
  label: string;
  value: number;
}

interface Bars3DProps {
  data: Bar3DDatum[];
  color: string;
  selectedIndex: number;
  onSelect: (index: number) => void;
  /** Spoken summary of the chart for screen readers. */
  accessibilityLabel: string;
  animationKey: string;
}

const W = 340;
const H = 214;
const BASE_Y = 172;
const MAX_H = 118;
const DX = 10;
const DY = 6;

/**
 * Isometric 3D bar chart. Each bar is drawn as three lit faces (front, top,
 * side) on a floor plane. All geometry comes straight from `data`.
 */
export function Bars3D({
  data,
  color,
  selectedIndex,
  onSelect,
  accessibilityLabel,
  animationKey,
}: Bars3DProps) {
  const { colors, mode } = useThemeColors();
  const rise = useRise(animationKey);
  const max = Math.max(1, ...data.map((item) => item.value));
  const left = 14;
  const right = W - 14 - DX;
  const slot = (right - left) / data.length;
  const barW = Math.min(30, slot * 0.58);

  const floorFill = mode === 'dark' ? 'rgba(255,255,255,0.045)' : 'rgba(40,40,110,0.06)';
  const gridStroke = mode === 'dark' ? 'rgba(255,255,255,0.09)' : 'rgba(40,40,110,0.12)';

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ width: '100%', aspectRatio: W / H }}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <LinearGradient id="barFront" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={shade(color, 0.12)} />
            <Stop offset="1" stopColor={shade(color, -0.18)} />
          </LinearGradient>
          <LinearGradient id="barFrontDim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={shade(color, 0.02)} stopOpacity={0.55} />
            <Stop offset="1" stopColor={shade(color, -0.3)} stopOpacity={0.55} />
          </LinearGradient>
        </Defs>

        {/* Floor plane */}
        <Polygon
          points={`${left - 4},${BASE_Y + 4} ${right + 4},${BASE_Y + 4} ${right + DX + 4},${BASE_Y - DY - 6} ${left + DX - 4},${BASE_Y - DY - 6}`}
          fill={floorFill}
        />
        {[0.5, 1].map((ratio) => (
          <Line
            key={`g${ratio}`}
            x1={left + DX}
            y1={BASE_Y - DY - 6 - ratio * MAX_H}
            x2={right + DX + 4}
            y2={BASE_Y - DY - 6 - ratio * MAX_H}
            stroke={gridStroke}
            strokeWidth={1}
            strokeDasharray="3 5"
          />
        ))}

        {data.map((item, index) => {
          const x = left + slot * index + (slot - barW) / 2;
          const h = Math.max(item.value > 0 ? 4 : 2, (item.value / max) * MAX_H * rise);
          const top = BASE_Y - h;
          const selected = index === selectedIndex;
          const front = selected ? 'url(#barFront)' : 'url(#barFrontDim)';
          const topFace = shade(color, selected ? 0.38 : 0.2);
          const sideFace = shade(color, selected ? -0.34 : -0.42);
          const empty = item.value === 0;

          return (
            <G
              key={`${item.label}-${index}`}
              onPress={() => onSelect(index)}
              opacity={empty ? 0.5 : 1}
            >
              {/* generous invisible hit area */}
              <Polygon
                points={`${x - 4},${BASE_Y} ${x + barW + DX + 4},${BASE_Y} ${x + barW + DX + 4},${BASE_Y - MAX_H - 14} ${x - 4},${BASE_Y - MAX_H - 14}`}
                fill="transparent"
              />
              {/* side */}
              <Polygon
                points={`${x + barW},${BASE_Y} ${x + barW + DX},${BASE_Y - DY} ${x + barW + DX},${top - DY} ${x + barW},${top}`}
                fill={sideFace}
              />
              {/* front */}
              <Polygon
                points={`${x},${BASE_Y} ${x + barW},${BASE_Y} ${x + barW},${top} ${x},${top}`}
                fill={front}
              />
              {/* top */}
              <Polygon
                points={`${x},${top} ${x + barW},${top} ${x + barW + DX},${top - DY} ${x + DX},${top - DY}`}
                fill={topFace}
              />
              {selected && item.value > 0 ? (
                <SvgText
                  x={x + barW / 2 + DX / 2}
                  y={top - DY - 7}
                  fontSize={12}
                  fontWeight="700"
                  fill={colors.text}
                  textAnchor="middle"
                >
                  {Math.round(item.value)}
                </SvgText>
              ) : null}
              <SvgText
                x={x + barW / 2 + DX / 2}
                y={BASE_Y + 22}
                fontSize={12}
                fontWeight={selected ? '700' : '500'}
                fill={selected ? colors.text : colors.muted}
                textAnchor="middle"
              >
                {item.label}
              </SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}
