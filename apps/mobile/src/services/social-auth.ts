/**
 * The social sign-in helpers.
 *
 * Both providers hand the client a credential, which is exactly what the
 * API expects: a Google ID token and a Facebook access token. The API
 * verifies them server side, so the client never asserts an identity.
 */

import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";

const googleClientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const facebookAppId = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID ?? "";

/**
 * The redirect the provider sends the user back to.
 */
const redirectUri = AuthSession.makeRedirectUri({
  scheme: "mobile",
  path: "login",
});

/**
 * Closes the browser tab when the provider redirects back on the web.
 */
export const completeAuthSession = (): void => {
  void WebBrowser.maybeCompleteAuthSession();
};

/**
 * Opens the Google account chooser and resolves with the ID token.
 *
 * The ID token is what the API verifies, so the token response is not
 * exchanged for a profile.
 */
export const requestGoogleCredential = async (): Promise<string | null> => {
  if (!googleClientId) {
    return null;
  }

  const discovery = await AuthSession.fetchDiscoveryAsync(
    "https://accounts.google.com",
  );

  const request = new AuthSession.AuthRequest({
    clientId: googleClientId,
    extraParams: { prompt: "select_account" },
    redirectUri,
    responseType: AuthSession.ResponseType.IdToken,
    scopes: ["openid", "email", "profile"],
    usePKCE: true,
  });

  const result = await request.promptAsync(discovery, {
    showInRecents: false,
  });

  if (result.type !== "success") {
    return null;
  }

  const params = result.params as { id_token?: string };

  return params.id_token ?? null;
};

/**
 * Opens the Facebook login dialog and resolves with the access token.
 *
 * Facebook returns an access token rather than an identity token, and the
 * API verifies it against the Graph API.
 */
export const requestFacebookCredential = async (): Promise<string | null> => {
  if (!facebookAppId) {
    return null;
  }

  const discovery = await AuthSession.fetchDiscoveryAsync(
    "https://graph.facebook.com",
  );

  const request = new AuthSession.AuthRequest({
    clientId: facebookAppId,
    redirectUri,
    responseType: AuthSession.ResponseType.Token,
    scopes: ["email", "public_profile"],
    usePKCE: true,
  });

  const result = await request.promptAsync(discovery, {
    showInRecents: false,
  });

  if (result.type !== "success") {
    return null;
  }

  const params = result.params as { access_token?: string };

  return params.access_token ?? null;
};
