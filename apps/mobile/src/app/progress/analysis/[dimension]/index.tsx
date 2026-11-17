import { Redirect, useLocalSearchParams } from "expo-router";

/** The former address of a dimension of the analysis. */
export default function ProgressDimensionRedirect() {
  const { dimension } = useLocalSearchParams<{ dimension: string }>();

  return (
    <Redirect
      href={{
        pathname: "/coach/analysis/[dimension]",
        params: { dimension: typeof dimension === "string" ? dimension : "" },
      }}
    />
  );
}
