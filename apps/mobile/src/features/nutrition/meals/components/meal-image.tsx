import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import type { MealImage as MealImageAsset } from "@aivo/types";

import { MealsRadius } from "../scale";
import { useMealsColors } from "../theme";

/**
 * The picture of a suggested dish.
 *
 * The picture is an asset of the product: it lives in the bucket of the
 * media and its address is public, so the client loads it directly and
 * never asks the API for it. The picture of a dish of the library is the
 * same for every user, so it never carries the session of the user.
 *
 * A dish without a picture shows a placeholder instead of a broken image: the
 * library grows one picture at a time, and a dish is a valid suggestion
 * before it has a picture.
 */
export function MealImage({
  image,
  size = 72,
  testID,
}: {
  /** The picture of the dish, or `null` when it has none. */
  image: MealImageAsset | null;
  /** The size of the picture, in points. */
  size?: number;
  testID?: string;
}) {
  const colors = useMealsColors();

  if (!image) {
    return (
      <View
        style={[
          styles.placeholder,
          {
            width: size,
            height: size,
            borderRadius: MealsRadius.md,
            backgroundColor: colors.surfaceLow,
          },
        ]}
        testID={testID ? `${testID}-placeholder` : undefined}
      >
        <AivoText style={styles.placeholderIcon}>🍽</AivoText>
      </View>
    );
  }

  return (
    <Image
      accessibilityIgnoresInvertColors
      contentFit="cover"
      source={{ uri: image.url }}
      style={{
        width: size,
        height: size,
        borderRadius: MealsRadius.md,
      }}
      testID={testID}
      transition={200}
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
    fontSize: 22,
  },
});
