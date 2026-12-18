import { continueRender, delayRender, staticFile } from "remotion";
import { theme } from "../theme";

const files: [string, string][] = [
  [theme.fonts.display, "fonts/InterDisplay-Black.otf"],
  [theme.fonts.displayBold, "fonts/InterDisplay-ExtraBold.otf"],
  [theme.fonts.body, "fonts/Inter-Medium.otf"],
  [theme.fonts.serif, "fonts/Lora-Italic.ttf"],
  [theme.fonts.arabic, "fonts/Amiri-Bold.ttf"],
];

let loaded = false;
export const loadFonts = () => {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  const handle = delayRender("fonts");
  Promise.all(
    files.map(([family, file]) => {
      const f = new FontFace(family, `url(${staticFile(file)})`);
      return f.load().then((ff) => document.fonts.add(ff));
    }),
  ).then(() => continueRender(handle));
};
