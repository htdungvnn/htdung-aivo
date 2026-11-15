import type { AiModelDefinition } from "./types";

/**
 * The cost estimation.
 *
 * The estimation is an estimate: the prices of the models are configuration
 * and they change over time. The estimation exists to rank the candidates
 * and to keep a request inside its budget, never to bill the user.
 */

/**
 * Estimate the number of the tokens of a request.
 *
 * The estimation is deliberately coarse: a request of a few hundred
 * characters is about a hundred tokens. The number only has to be good
 * enough to compare two models.
 */
export function estimateAiTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Estimate the cost of a request.
 *
 * @param model The model that would answer.
 * @param inputTokens The number of the tokens of the input.
 * @param outputTokens The number of the tokens of the answer.
 * @returns The estimated cost, in US dollars.
 */
export function estimateAiCost(
  model: AiModelDefinition,
  inputTokens: number,
  outputTokens: number,
): number {
  const input = (inputTokens / 1_000_000) * model.inputCostPerMillion;
  const output = (outputTokens / 1_000_000) * model.outputCostPerMillion;

  return input + output;
}

/**
 * The combined price of one million tokens of a model.
 *
 * The ranking uses the combined price, because a request of AIVO sends a
 * short input and reads a short answer.
 */
export function blendedCostPerMillion(model: AiModelDefinition): number {
  return model.inputCostPerMillion + model.outputCostPerMillion;
}