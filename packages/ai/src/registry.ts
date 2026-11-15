import type {
  AiModelDefinition,
  AiModelRegistry,
  AiModelRegistryOptions,
  AiModelTier,
} from "./types";

/**
 * The model registry.
 *
 * The registry is the only place where a model identifier lives. A feature
 * never names a model: it names a tier, and the registry resolves the models
 * of that tier. Replacing a model is therefore a change of the
 * configuration, and never a change of a feature.
 */
export function createAiModelRegistry(
  options: AiModelRegistryOptions,
): AiModelRegistry {
  const models = [...options.models];

  const byTier = (tier: AiModelTier): AiModelDefinition[] =>
    models
      .filter((model) => model.tier === tier)
      .sort((left, right) => left.priority - right.priority);

  return {
    all: models,
    byTier,
    find: (id: string): AiModelDefinition | null =>
      models.find((model) => model.id === id) ?? null,
  };
}

/**
 * Find a model in a registry.
 *
 * @returns The model, or `null` when the registry does not know it.
 */
export function findAiModel(
  registry: AiModelRegistry,
  id: string,
): AiModelDefinition | null {
  return registry.find(id);
}