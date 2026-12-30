import Svg, { Path } from "react-native-svg";
export const FilterLine = (props) => (
  <Svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24" {...props}>
    <Path
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.75}
      d="M4 7h7M17 7h3M4 17h3M13 17h7M14 4.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5M10 14.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5"
    />
  </Svg>
);
