/**
 * The floating navigation of the Mobile app on the web.
 *
 * The web build of the app uses the tabs of Expo Router, which live in the
 * document and cannot float over the content of a tab. The web build keeps
 * that bar, so the floating bar does not exist there.
 */

/** The floating navigation of the web build. */
export function FloatingTabBar(): null {
  return null;
}
