import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export type AuthButtonVariant = "primary" | "secondary";

export type AuthButtonProps = {
  label: string;
  onPress: () => void;
  variant?: AuthButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  /** Rendered before the label, e.g. a provider logo. */
  icon?: React.ReactNode;
  testID?: string;
};

/**
 * The primary sign-in button.
 *
 * The button is disabled while a request is in flight so a user cannot submit
 * the same action twice.
 */
export function AuthButton({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon,
  testID,
}: AuthButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      testID={testID}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === "primary" ? styles.primary : styles.secondary,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator
            size="small"
            color={variant === "primary" ? "#ffffff" : "#11181c"}
          />
        ) : (
          icon
        )}
        <Text
          style={[
            styles.label,
            variant === "primary" ? styles.primaryLabel : styles.secondaryLabel,
          ]}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  primary: {
    backgroundColor: "#208AEF",
  },
  secondary: {
    backgroundColor: "#F0F0F3",
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.8,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
  },
  primaryLabel: {
    color: "#ffffff",
  },
  secondaryLabel: {
    color: "#11181c",
  },
});
