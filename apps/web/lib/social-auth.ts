"use client";

/**
 * The social sign-in helpers.
 *
 * Both providers hand the client a credential, which is exactly what the
 * API expects: a Google ID token and a Facebook access token. The API
 * verifies them server side, so the client never asserts an identity.
 */

const GOOGLE_SCRIPT = "https://accounts.google.com/gsi/client";
const FACEBOOK_SCRIPT = "https://connect.facebook.net/en_US/sdk.js";

type GoogleCredentialResponse = {
  credential?: string;
};

type GoogleAccountsId = {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    ux_mode?: string;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type: string;
      theme: string;
      size: string;
      shape: string;
      width?: number;
      text?: string;
      logo_alignment?: string;
    },
  ) => void;
};

type FacebookAuthResponse = {
  accessToken: string;
};

type FacebookSdk = {
  init: (config: {
    appId: string;
    cookie?: boolean;
    xfbml?: boolean;
    version: string;
  }) => void;
  login: (
    callback: (response: { authResponse: FacebookAuthResponse | null }) => void,
    options: { scope: string },
  ) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } };
    FB?: FacebookSdk;
  }
}

const loadScript = (src: string, id: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const existing = document.getElementById(id);

    if (existing) {
      resolve();
      return;
    }

    const script = document.createElement("script");

    script.id = id;
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Could not load ${src}`));

    document.head.appendChild(script);
  });

/**
 * Loads the Google Identity Services client.
 *
 * The script is loaded once and the promise is reused, so a second sign-in
 * attempt does not fetch it again.
 */
export const loadGoogleIdentity = async (): Promise<GoogleAccountsId | null> => {
  try {
    await loadScript(GOOGLE_SCRIPT, "google-identity-services");

    return window.google?.accounts.id ?? null;
  } catch {
    return null;
  }
};

/**
 * Renders the Google button into a host element.
 *
 * The design uses a custom button, but Google only opens its account
 * chooser from the button it renders itself. The rendered button is
 * therefore kept in the DOM but pushed out of view, and the custom button
 * clicks it.
 */
export const mountGoogleButton = async (
  clientId: string,
  host: HTMLElement,
  onCredential: (credential: string) => void,
): Promise<boolean> => {
  const google = await loadGoogleIdentity();

  if (!google) {
    return false;
  }

  google.initialize({
    cancel_on_tap_outside: true,
    callback: (response) => {
      if (response.credential) {
        onCredential(response.credential);
      }
    },
    client_id: clientId,
    ux_mode: "popup",
  });

  google.renderButton(host, {
    logo_alignment: "left",
    shape: "rectangular",
    size: "large",
    text: "continue_with",
    theme: "filled_black",
    type: "standard",
    width: 240,
  });

  return true;
};

/**
 * Loads the Facebook SDK.
 */
export const loadFacebookSdk = async (): Promise<FacebookSdk | null> => {
  await loadScript(FACEBOOK_SCRIPT, "facebook-sdk").catch(() => undefined);

  return window.FB ?? null;
};

/**
 * Opens the Facebook login dialog and resolves with the access token.
 */
export const requestFacebookCredential = async (
  appId: string,
): Promise<string | null> => {
  const sdk = await loadFacebookSdk();

  if (!sdk) {
    return null;
  }

  sdk.init({ appId, cookie: false, version: "v21.0", xfbml: false });

  return new Promise((resolve) => {
    sdk.login(
      (response) => resolve(response.authResponse?.accessToken ?? null),
      { scope: "email" },
    );
  });
};
