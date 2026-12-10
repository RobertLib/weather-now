import { Inter } from "next/font/google";

/**
 * Inter with its optical-size axis: body copy uses the text cut, and large
 * figures (the hero temperature, headings) switch to the tighter display cut
 * on their own.
 */
export const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  axes: ["opsz"],
  display: "swap",
});
