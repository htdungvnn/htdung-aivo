import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useLocale } from "@/features/settings/locale-provider";

import { mealPhotoUrl } from "../api";
import { useNutritionColors } from "../theme";

/**
 * The photo of a meal.
 *
 * The photo is never a public URL: the API checks the session and the
 * ownership of the meal, so the request carries the bearer token. A meal
 * without a photo, a photo of a plan that does not carry the feature, or a
 * photo that was already deleted after a month, shows the placeholder.
 */
export type MealPhotoProps = {
  /** The id of the meal. */
  mealId: string;
  /** True when the meal has a photo to show. */
  hasPhoto: boolean;
  /** The size of the photo in points. */
  size?: number;
  /** The test id of the photo. */
  testID?: string;
};

export function MealPhoto({
  mealId,
  hasPhoto,
  size = 56,
  testID,
}: MealPhotoProps) {
  const { getToken } = useAuth();
  const { t } = useLocale();
  const colors = useNutritionColors();

  // The loaded photo belongs to the meal it was loaded for, so a new meal
  // never shows the photo of the previous one.
  const [loaded, setLoaded] = useState<{
    mealId: string;
    uri: string;
  } | null>(null);

  useEffect(() => {
    if (!hasPhoto) {
      return;
    }

    let active = true;
    let objectUrl: string | null = null;

    const run = async () => {
      const token = await getToken();

      if (!token || !active) {
        return;
      }

      // The photo is fetched through the API, so the bytes never sit in a
      // public URL. The token travels in the header of the request.
      const blob = await fetch(mealPhotoUrl(mealId), {
        headers: { authorization: `Bearer ${token}` },
      })
        .then((response) => (response.ok ? response.blob() : null))
        .catch(() => null);

      if (!blob || !active) {
        return;
      }

      objectUrl = URL.createObjectURL(blob);

      if (!active) {
        URL.revokeObjectURL(objectUrl);
        return;
      }

      setLoaded({ mealId, uri: objectUrl });
    };

    void run();

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [getToken, hasPhoto, mealId]);

  const uri = loaded?.mealId === mealId ? loaded.uri : null;

  if (!uri) {
    return (
      <View
        style={[
          styles.placeholder,
          {
            width: size,
            height: size,
            borderRadius: Math.round(size / 4),
            backgroundColor: colors.surface,
          },
        ]}
        testID={testID ? `${testID}-placeholder` : undefined}
      >
        <AivoText style={styles.placeholderIcon}>🍽</AivoText>
        <AivoText style={styles.placeholderLabel}>
          {t("nutrition.mealPhotoPlaceholder")}
        </AivoText>
      </View>
    );
  }

  return (
    <Image
      accessibilityLabel={t("nutrition.mealPhotoLabel")}
      contentFit="cover"
      source={{ uri }}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size / 4),
      }}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  placeholder: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  placeholderIcon: {
    fontSize: 18,
  },
  placeholderLabel: {
    fontSize: 8,
    opacity: 0.6,
    textAlign: "center",
  },
});
