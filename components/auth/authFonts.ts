import { Inter, Montserrat, Playfair_Display } from "next/font/google";

export const dmSans = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--tl-auth-font-body",
});

export const outfit = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--tl-auth-font-head",
});

export const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--tl-auth-font-serif",
});
