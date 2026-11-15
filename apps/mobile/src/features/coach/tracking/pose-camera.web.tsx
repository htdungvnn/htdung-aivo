import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";
import { paletteFor } from "@aivo/theme";

import type { DetectorResult } from "./engine";

/**
 * The camera of the coach, on the web.
 *
 * The native MediaPipe camera has no web implementation: it renders a native
 * view and runs the inference on the device. The web build of the app
 * therefore shows the placeholder instead of the camera, so the rest of the
 * screen can still be reviewed in a browser.
 *
 * The placeholder is honest: it says that the camera is not available here
 * instead of pretending that the detection runs.
 */
export type PoseCameraProps = {
  cameraFacing?: "front" | "back";
  onDetection: (result: DetectorResult) => void;
  onError: () => void;
  onReady?: () => void;
  onPermissionDenied?: () => void;
  isRecording?: boolean;
  onRecordingFinished?: (uri: string) => void;
  skeleton?: unknown;
};

export function PoseCamera({ onReady }: PoseCameraProps) {
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  void onReady;

  return (
    <View
      style={[styles.container, { backgroundColor: colors.brandDeep }]}
      testID="pose-camera-placeholder"
    >
      <AivoText style={[styles.title, { color: colors.ink }]}>
        {t("coach.camera.webUnavailable")}
      </AivoText>

      <AivoText style={[styles.description, { color: colors.muted }]}>
        {t("coach.camera.webHint")}
      </AivoText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 24,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
  description: {
    fontSize: 14,
    lineHeight: 19,
    textAlign: "center",
  },
});
