/**
 * The visibility of the native tab bar.
 *
 * The tab bar of the signed-in area floats over the content on iOS 26, so a
 * screen that fills the screen has to hide it. The session of the coach is
 * such a screen: the camera is the whole screen and the button that starts
 * the tracking would sit under the bar.
 */

/**
 * The controller of the visibility of the tab bar.
 */
export type TabBarVisibilityController = {
  /** Whether the bar is hidden right now. */
  readonly isHidden: boolean;
  /** Ask for the bar to be hidden. */
  readonly hide: () => void;
  /** Give the request back. */
  readonly show: () => void;
};

/**
 * Create the controller of the visibility of the tab bar.
 *
 * The controller counts the screens that asked for the bar to be hidden. The
 * count matters because the screens of the coach follow each other: the
 * summary replaces the session, and the bar must stay hidden while the
 * second screen asks for it, even when the first one puts its request back.
 *
 * The controller tells the owner of the bar about every change, so the
 * owner does not have to poll it.
 */
export function createTabBarVisibilityController(
  onChange: (isHidden: boolean) => void,
): TabBarVisibilityController {
  let hiddenRequests = 0;

  const publish = () => {
    onChange(hiddenRequests > 0);
  };

  return {
    get isHidden() {
      return hiddenRequests > 0;
    },
    hide: () => {
      hiddenRequests += 1;
      publish();
    },
    show: () => {
      hiddenRequests = Math.max(0, hiddenRequests - 1);
      publish();
    },
  };
}
