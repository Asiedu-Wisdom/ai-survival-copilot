// Light / dark appearance. Pure (no React) so tests and the <head> script can use it.
// The choice is kept on the device as a preference (lib/deviceData.ts).

export const THEME_KEY = "sc-theme";
export const THEMES = ["light", "dark", "system"] as const;
/** "system": follow the device's setting, live. */
export type ThemeChoice = (typeof THEMES)[number];
/** Anyone who hasn't chosen gets the light look. "system" is saved like the others. */
export const DEFAULT_THEME: ThemeChoice = "light";

/** Browser bar colour for each look (the page background). */
export const THEME_COLORS = { light: "#ffffff", dark: "#0a0a0a" } as const;

export function isThemeChoice(x: unknown): x is ThemeChoice {
  return x === "light" || x === "dark" || x === "system";
}

/** Whether the page should be dark, given the saved choice and the device's setting. */
export function resolveDark(saved: string | null | undefined, deviceDark: boolean): boolean {
  const choice = isThemeChoice(saved) ? saved : DEFAULT_THEME;
  return choice === "dark" || (choice === "system" && deviceDark);
}

/**
 * Runs in <head> before the first paint (app/layout.tsx), so a dark page never flashes white.
 * Also exposed as window.__scApplyTheme for the settings page and device changes.
 */
export const themeScript = `(function(){function a(){var s=null;try{s=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}var d=s==="dark"||(s==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++){m[i].setAttribute("content",d?${JSON.stringify(THEME_COLORS.dark)}:${JSON.stringify(THEME_COLORS.light)});m[i].removeAttribute("media")}}window.__scApplyTheme=a;a();document.addEventListener("DOMContentLoaded",a);})()`;
