import { createTheme } from "@openuidev/react-ui";

/** Slip's palette: paper, ink, and the green of a paid stamp. Built once. */
export const lightTheme = createTheme({
  background: "#FBFAF7",
  textNeutralPrimary: "#17170F",
  textNeutralSecondary: "#5F5E55",
  interactiveAccentDefault: "#0F6B4F",
  interactiveAccentHover: "#0B5540",
  textAccentPrimary: "#FFFFFF",
  textWhite: "#FFFFFF",
  borderDefault: "#E4E1D8",
  chatUserResponseBg: "#0F6B4F",
  chatUserResponseText: "#FFFFFF",
  sunkLight: "#F4F1E8",
  highlightSubtle: "#F6F3EB",
  defaultChartPalette: ["#0F6B4F", "#2E9C74", "#8FBFAC", "#C9A227"],
  barChartPalette: ["#0F6B4F", "#2E9C74", "#8FBFAC", "#C9A227"],
  radiusM: "10px",
});

export const darkTheme = createTheme({
  background: "#12120F",
  textNeutralPrimary: "#F2F1EA",
  textNeutralSecondary: "#A3A29A",
  interactiveAccentDefault: "#2E9C74",
  interactiveAccentHover: "#3FB287",
  textAccentPrimary: "#08170F",
  textWhite: "#FFFFFF",
  borderDefault: "#2C2C26",
  chatUserResponseBg: "#2E9C74",
  chatUserResponseText: "#08170F",
  sunkLight: "#1E1E19",
  highlightSubtle: "#1C1C17",
  defaultChartPalette: ["#2E9C74", "#4FBE8F", "#8FBFAC", "#D9B74A"],
  barChartPalette: ["#2E9C74", "#4FBE8F", "#8FBFAC", "#D9B74A"],
  radiusM: "10px",
});
