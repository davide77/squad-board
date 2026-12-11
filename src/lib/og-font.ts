import { OG_IMAGE } from "@/constants/seo";

const TTF_URL = /src: url\((.+?)\) format\('truetype'\)/;

/**
 * Saira Condensed Bold as TTF, which Satori (next/og) can read, for the share pictures.
 * Falls back to the built-in font when Google Fonts can't be reached.
 */
export async function headlineFont() {
  try {
    const css = await (await fetch(OG_IMAGE.fontCss)).text();
    const url = TTF_URL.exec(css)?.[1];
    if (!url) return [];
    const data = await (await fetch(url)).arrayBuffer();
    return [{ name: OG_IMAGE.fontName, data, weight: 700 as const, style: "normal" as const }];
  } catch {
    return [];
  }
}
