import { openBrowserAsync } from "expo-web-browser";
import { Pressable, StyleSheet, View } from "react-native";

import { AIVO_WEB_URL } from "@aivo/navigation";
import type { TranslationKey } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";
import { useTheme } from "@/hooks/use-theme";

/**
 * The legal documents of AIVO. They are public web pages, so the app opens
 * them in the in-app browser instead of keeping a second copy of the text.
 */
export const LEGAL_LINKS: readonly {
  slug: string;
  labelKey: TranslationKey;
}[] = [
  { slug: "terms", labelKey: "legal.link.terms" },
  { slug: "privacy", labelKey: "legal.link.privacy" },
  { slug: "subscription", labelKey: "legal.link.subscription" },
  { slug: "refund", labelKey: "legal.link.refund" },
  { slug: "ai-disclaimer", labelKey: "legal.link.aiDisclaimer" },
];

/** The public address of a legal document. */
export function legalUrl(slug: string): string {
  return new URL(`/legal/${slug}`, AIVO_WEB_URL).toString();
}

function openLegal(slug: string) {
  void openBrowserAsync(legalUrl(slug));
}

/**
 * One tappable link to a legal document, at least 44 points tall.
 */
function LegalLink({
  slug,
  label,
}: {
  slug: string;
  label: string;
}) {
  const colors = useTheme();

  return (
    <Pressable
      accessibilityRole="link"
      hitSlop={4}
      onPress={() => openLegal(slug)}
      style={styles.link}
      testID={`legal-link-${slug}`}
    >
      <AivoText style={[styles.linkLabel, { color: colors.brand }]}>
        {label}
      </AivoText>
    </Pressable>
  );
}

/**
 * The sentence under the sign-in form: continuing means accepting the terms
 * and the privacy policy.
 */
export function LoginLegalNotice() {
  const { t } = useLocale();
  const colors = useTheme();
  const textStyle = [styles.text, { color: colors.textSecondary }];

  return (
    <View style={styles.notice} testID="login-legal">
      <AivoText style={textStyle}>{t("legal.loginPrefix")}</AivoText>
      <LegalLink label={t("legal.link.terms")} slug="terms" />
      <AivoText style={textStyle}>{t("legal.loginAnd")}</AivoText>
      <LegalLink label={t("legal.link.privacy")} slug="privacy" />
      <AivoText style={textStyle}>{t("legal.loginSuffix").trim()}</AivoText>
    </View>
  );
}

/**
 * The list of the five documents, for the privacy screen of the settings.
 */
export function LegalLinkList() {
  const { t } = useLocale();

  return (
    <View>
      {LEGAL_LINKS.map((link) => (
        <LegalLink
          key={link.slug}
          label={t(link.labelKey)}
          slug={link.slug}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    columnGap: 4,
  },
  text: {
    fontSize: 14,
    textAlign: "center",
  },
  link: {
    minHeight: 44,
    justifyContent: "center",
  },
  linkLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
});
