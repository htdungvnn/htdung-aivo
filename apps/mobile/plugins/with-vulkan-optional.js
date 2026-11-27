const { withAndroidManifest } = require("@expo/config-plugins");

/**
 * The Vulkan feature of the Android manifest.
 *
 * React Native Skia 3 renders with Graphite: Vulkan on Android. The library
 * declares Vulkan 1.1 as a required feature, and the Play Store then stops
 * serving the app to every device without it.
 *
 * AIVO is a fitness app: the charts of the analysis are a part of it, not
 * the reason to install it. Losing the older devices would be a worse trade
 * than a blank chart on the few devices that have no Vulkan.
 *
 * This plugin removes the declaration, so the app reaches every device the
 * app itself supports. A device without Vulkan still runs the app: the
 * charts say they cannot be drawn, and the numbers stay on the screen.
 */
const VULKAN_FEATURE = "android.hardware.vulkan.version";

/** @type {import('@expo/config-plugins').ConfigPlugin} */
function withVulkanOptional(config) {
  return withAndroidManifest(config, (manifestConfig) => {
    const manifest = manifestConfig.modResults;

    manifest.manifest = manifest.manifest ?? [];
    manifest.manifest["uses-feature"] = manifest.manifest["uses-feature"] ?? [];

    manifest.manifest["uses-feature"] = manifest.manifest["uses-feature"].filter(
      (feature) => feature?.$?.["android:name"] !== VULKAN_FEATURE,
    );

    // The marker tells the manifest merger to drop the declaration the
    // library brings, instead of merging it with this one.
    manifest.manifest["uses-feature"].push({
      $: {
        "android:name": VULKAN_FEATURE,
        "tools:node": "remove",
      },
    });

    manifest.manifest.$ = {
      ...manifest.manifest.$,
      "xmlns:tools": "http://schemas.android.com/tools",
    };

    return manifestConfig;
  });
}

module.exports = withVulkanOptional;
