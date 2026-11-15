import { useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type TextInputInstance,
  type TextInputKeyPressEvent,
} from "react-native";

import { AivoInput } from "@/components/aivo-input";
import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";
import { useTheme } from "@/hooks/use-theme";
import { useScreenLayout } from "@/hooks/use-screen-layout";

import { OTP_LENGTH } from "../constants";
import { sanitizeOtpInput, splitPastedCode } from "../otp";

export type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  editable?: boolean;
  testID?: string;
};

/**
 * A six digit verification code input.
 *
 * The digits are entered in separate boxes. Typing advances the focus, backspace
 * moves it back, and pasting a full code distributes it across the boxes.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  editable = true,
  testID,
}: OtpInputProps) {
  const inputs = useRef<(TextInputInstance | null)[]>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const { t } = useLocale();
  const colors = useTheme();
  const { isCompact } = useScreenLayout();

  const digits = sanitizeOtpInput(value).split("");
  const filled = Array.from(
    { length: OTP_LENGTH },
    (_, index) => digits[index] ?? "",
  );

  const focusBox = (index: number) => {
    if (index < 0 || index >= OTP_LENGTH) {
      return;
    }
    inputs.current[index]?.focus();
  };

  const commit = (next: string) => {
    onChange(next);
    if (next.length === OTP_LENGTH) {
      onComplete?.(next);
    }
  };

  const handleChange = (index: number, text: string) => {
    // A paste delivers the whole code to a single field.
    if (text.length > 1) {
      const pasted = splitPastedCode(text);
      const next = pasted.join("");
      commit(next);
      focusBox(Math.min(pasted.length, OTP_LENGTH - 1));
      return;
    }

    const digit = sanitizeOtpInput(text);
    const next = filled.slice();
    next[index] = digit;

    if (digit && index < OTP_LENGTH - 1) {
      focusBox(index + 1);
    }

    commit(next.join(""));
  };

  const handleKeyPress = (index: number, event: TextInputKeyPressEvent) => {
    if (event.nativeEvent.key !== "Backspace") {
      return;
    }

    if (filled[index]) {
      const next = filled.slice();
      next[index] = "";
      commit(next.join(""));
      return;
    }

    if (index > 0) {
      const next = filled.slice();
      next[index - 1] = "";
      commit(next.join(""));
      focusBox(index - 1);
    }
  };

  return (
    <View
      style={[styles.container, isCompact ? styles.containerCompact : null]}
      testID={testID}
    >
      {filled.map((digit, index) => (
        <AivoInput
          key={index}
          ref={(node) => {
            inputs.current[index] = node;
          }}
          value={digit}
          onChangeText={(text) => handleChange(index, text)}
          onKeyPress={(event) => handleKeyPress(index, event)}
          onFocus={() => setFocusedIndex(index)}
          onBlur={() =>
            setFocusedIndex((current) => (current === index ? null : current))
          }
          editable={editable}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={OTP_LENGTH}
          selectTextOnFocus
          textContentType="oneTimeCode"
          autoComplete={index === 0 ? "sms-otp" : "off"}
          accessibilityLabel={t("a11y.verificationDigit", { index: index + 1 })}
          testID={`otp-input-${index}`}
          style={[
            styles.input,
            isCompact ? styles.inputCompact : null,
            {
              borderColor: focusedIndex === index ? colors.brand : colors.line,
              color: colors.ink,
              backgroundColor: colors.surface,
            },
          ]}
        />
      ))}
    </View>
  );
}

/**
 * A read-only preview of the verification code.
 */
export function OtpCodeBadge({ code }: { code: string }) {
  const colors = useTheme();

  return (
    <Pressable
      accessibilityRole="text"
      style={[styles.badge, { backgroundColor: colors.surfaceAlt }]}
    >
      <AivoText style={[styles.badgeText, { color: colors.ink }]}>{code}</AivoText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  /*
    A phone narrower than 390 points cannot hold six boxes of 40 points and
    their gaps, so the boxes shrink and the gap shrinks with them. The code
    always fits the screen.
  */
  containerCompact: {
    gap: 4,
  },
  input: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 56,
    minWidth: 40,
    borderRadius: 12,
    borderWidth: 1,
    textAlign: "center",
    fontSize: 22,
    fontWeight: "600",
  },
  inputCompact: {
    minWidth: 0,
    borderRadius: 10,
    fontSize: 20,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
