import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import { useTheme } from "@/theme";

type LineChartProps = {
  values: number[];
  max: number;
  height?: number;
};

// Smooth line with a soft purple fill under it (Budget screen)
export function LineChart({ values, max, height = 110 }: LineChartProps) {
  // The chart needs its width in pixels, so it measures itself first
  const [width, setWidth] = useState(0);

  return (
    <View style={{ height }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && values.length > 1 && <Chart values={values} max={max} width={width} height={height} />}
    </View>
  );
}

function Chart({ values, max, width, height }: Required<LineChartProps> & { width: number }) {
  const { colors } = useTheme();
  const points = values.map((value, i) => ({
    x: 6 + (i / (values.length - 1)) * (width - 12),
    y: height - 6 - (value / max) * (height - 16),
  }));

  // Curve going through every point
  let line = `M${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const before = points[i - 1] ?? points[i];
    const start = points[i];
    const end = points[i + 1];
    const after = points[i + 2] ?? end;
    const control1 = { x: start.x + (end.x - before.x) / 6, y: start.y + (end.y - before.y) / 6 };
    const control2 = { x: end.x - (after.x - start.x) / 6, y: end.y - (after.y - start.y) / 6 };
    line += ` C${control1.x},${control1.y} ${control2.x},${control2.y} ${end.x},${end.y}`;
  }

  const last = points[points.length - 1];
  const area = `${line} L${last.x},${height} L${points[0].x},${height} Z`;

  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id="spendingArea" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.primary} stopOpacity={0.16} />
          <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Line x1={0} x2={width} y1={height * 0.3} y2={height * 0.3} stroke={colors.border} />
      <Line x1={0} x2={width} y1={height * 0.62} y2={height * 0.62} stroke={colors.border} />
      <Path d={area} fill="url(#spendingArea)" />
      <Path d={line} fill="none" stroke={colors.primary} strokeWidth={2.5} strokeLinecap="round" />
      <Circle cx={last.x} cy={last.y} r={4} fill={colors.primary} stroke={colors.card} strokeWidth={2} />
    </Svg>
  );
}
