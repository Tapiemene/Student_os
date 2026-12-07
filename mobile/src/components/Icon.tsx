import Svg, { Circle, Path } from "react-native-svg";
import { useTheme } from "@/theme";

// Icons copied from the design: each one is a list of SVG lines on a 24 × 24 grid
const PATHS = {
  home: ["M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"],
  book: ["M2.5 5.5c3-1.3 6.3-1.3 9.5 1 3.2-2.3 6.5-2.3 9.5-1V19c-3-1.3-6.3-1.3-9.5 1-3.2-2.3-6.5-2.3-9.5-1z", "M12 6.5V20"],
  checkCircle: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "m8.5 12 2.5 2.5 4.5-5"],
  wallet: ["M3.5 7A2 2 0 0 1 5.5 5h12a1 1 0 0 1 1 1v2", "M3.5 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1h-14a2 2 0 0 1-2-2", "M16 14h2"],
  sparkles: ["M10 3.5l1.8 4.9 4.9 1.8-4.9 1.8L10 16.9l-1.8-4.9-4.9-1.8 4.9-1.8z", "M18 3v4", "M16 5h4", "M18.5 15.5v4", "M16.5 17.5h4"],
  bell: ["M6 9a6 6 0 1 1 12 0c0 6.5 2.5 8 2.5 8h-17S6 15.5 6 9", "M10.3 20.5a1.9 1.9 0 0 0 3.4 0"],
  plus: ["M12 5v14", "M5 12h14"],
  x: ["M6 6l12 12", "M18 6 6 18"],
  search: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "m20 20-4-4"],
  sliders: ["M4 7h9", "M17 7h3", "M4 17h3", "M11 17h9", "M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"],
  arrowUR: ["M7 17 17 7", "M8 7h9v9"],
  arrowR: ["M5 12h14", "m13 6 6 6-6 6"],
  arrowL: ["M19 12H5", "m11 6-6 6 6 6"],
  chevL: ["m15 6-6 6 6 6"],
  chevR: ["m9 6 6 6-6 6"],
  chevD: ["m6 9 6 6 6-6"],
  cal: ["M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z", "M4 10h16", "M8 3v4", "M16 3v4"],
  calClock: ["M20 11V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5", "M4 10h16", "M8 3v4", "M16 3v4", "M17 22a5 5 0 1 0 0-10 5 5 0 0 0 0 10z", "M17 15.5V17l1 1"],
  clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 7v5l3 2"],
  flame: ["M12 3c1 3.4 6 5.4 6 11a6 6 0 0 1-12 0c0-2.5 1.2-4.2 2.6-5.3.2 2 1 3.2 2.4 3.5-.5-3.4 0-6.6 1-9.2z"],
  cap: ["M2 9.5 12 5l10 4.5L12 14z", "M6 11.5V16c3.5 2.3 8.5 2.3 12 0v-4.5", "M22 9.5V14"],
  cpu: ["M7 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z", "M9.5 9.5h5v5h-5z", "M9 2v3", "M15 2v3", "M9 19v3", "M15 19v3", "M2 9h3", "M2 15h3", "M19 9h3", "M19 15h3"],
  chart: ["M4 4v16h16", "m7.5 15 3.5-4 3 3 5-6"],
  phone: ["M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z", "M11 18h2"],
  code: ["m9 8-4 4 4 4", "m15 8 4 4-4 4"],
  edit: ["M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5", "M18.4 2.6a2 2 0 0 1 3 3L12 15l-4 1 1-4z"],
  eye: ["M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
  eyeOff: ["M3 3l18 18", "M10.6 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.8", "M6.6 6.6C3.9 8.4 2.5 12 2.5 12S6 19 12 19a9.6 9.6 0 0 0 5.4-1.6", "M9.9 9.9a3 3 0 0 0 4.2 4.2"],
  shield: ["M12 3 4.5 6v6c0 4.8 3.3 7.8 7.5 9 4.2-1.2 7.5-4.2 7.5-9V6z", "m9 12 2 2 4-4"],
  chat: ["M21 12a8.5 8.5 0 0 1-12.5 7.5L3.5 21l1.4-4.6A8.5 8.5 0 1 1 21 12z"],
  logout: ["M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4", "m15 16 4-4-4-4", "M19 12H9"],
  sun: ["M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M12 2.5v2", "M12 19.5v2", "M5.3 5.3l1.4 1.4", "M17.3 17.3l1.4 1.4", "M2.5 12h2", "M19.5 12h2", "M5.3 18.7l1.4-1.4", "M17.3 6.7l1.4-1.4"],
  moon: ["M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"],
  bus: ["M6 4h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", "M4 11h16", "M8 18v2", "M16 18v2", "M8 14.5h.01", "M16 14.5h.01"],
  fork: ["M7 3v8", "M4.5 3v5a2.5 2.5 0 0 0 5 0V3", "M7 11v10", "M17 21V3c-2 1-3.5 3.5-3.5 7h3.5"],
  ticket: ["M3 8V6h18v2a2 2 0 0 0 0 4v2a2 2 0 0 0 0 4v0H3v-2a2 2 0 0 0 0-4V9.5", "M10 9v6", "M14 9v6"],
  party: ["M4 20 8.5 8l7.5 7.5z", "M14 4.5l.8 1.6", "M19.5 9.5l1.6-.8", "M17.5 3.5l-1 2.5", "M20.5 14l-2.4-.6", "M11 3.5l.4 1.5"],
  check: ["m5 12.5 4.5 4.5L19 7"],
  trash: ["M4 7h16", "M10 11v6", "M14 11v6", "M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12", "M9 7V4h6v3"],
};

export type IconName = keyof typeof PATHS | "dots";

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
};

export function Icon({ name, size = 20, color, strokeWidth = 1.8 }: IconProps) {
  const { colors } = useTheme();
  // Without a color, an icon takes the theme's text color.
  const iconColor = color ?? colors.text;

  if (name === "dots") {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx={5} cy={12} r={1.8} fill={iconColor} />
        <Circle cx={12} cy={12} r={1.8} fill={iconColor} />
        <Circle cx={19} cy={12} r={1.8} fill={iconColor} />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {PATHS[name].map((line) => (
        <Path
          key={line}
          d={line}
          fill="none"
          stroke={iconColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
