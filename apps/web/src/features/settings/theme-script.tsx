import { DEFAULT_THEME_MODE } from "@aivo/theme";

/**
 * The script that applies the theme before the first paint.
 *
 * It runs in the `<head>`, before the stylesheets are applied, so the very
 * first frame already carries the right theme. Without it the page would
 * flash light before React hydrates.
 *
 * The script is intentionally tiny and dependency free: it is inlined in the
 * document, so it cannot wait for a bundle.
 */
const SCRIPT = `(function(){try{
var stored=window.localStorage.getItem("aivo.theme");
var mode=stored==="light"||stored==="dark"?stored:${JSON.stringify(DEFAULT_THEME_MODE)};
if(mode!=="light"&&mode!=="dark"){mode=${JSON.stringify(DEFAULT_THEME_MODE)};}
var root=document.documentElement;
root.classList.toggle("dark",mode==="dark");
root.style.colorScheme=mode;
}catch(e){}})();`;

/**
 * The theme script of the document.
 *
 * Render it inside the `<head>`, before the stylesheets.
 */
export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
