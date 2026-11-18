import {
  AI_BUDGET_TIERS,
  candidateTiers,
  estimateAiCost,
  estimateAiTokens,
  resolveAiPolicy,
  resolveAiPromptBudget,
  selectAiCandidates,
  tierForComplexity,
} from "@aivo/ai";
import type {
  AiCapability,
  AiComplexity,
  AiFeature,
  AiLatency,
  AiModelDefinition,
  AiModelTier,
  AiQuality,
  AiRouteRequest,
  AiTask,
} from "@aivo/ai";
import type { z } from "zod";

import type { AiUsageRepository } from "../../db/types";
import type { AiConfig } from "./ai.config";
import type { AiGateCheck } from "./ai-gate";

/**
 * The router of the AI models of AIVO.
 *
 * The router is the only place where AIVO talks to a model. A feature
 * describes what it needs, the router resolves the cheapest model that
 * satisfies the description, runs it, validates the answer, escalates to a
 * stronger model when the answer is unusable and records what it cost.
 *
 * The features never name a model. The identifiers and the prices live in
 * the configuration, so replacing a model never touches a feature.
 */

/** A message of the conversation with the model. */
export type AiRouterMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

/** The image the model analyses, when the task needs one. */
export type AiRouterImage = {
  /** The image, encoded as a base64 string. */
  base64: string;
  /** The media type of the image, for example `image/jpeg`. */
  mediaType?: string;
};

/** The request of a routed inference. */
export type AiRouterRequest<T> = {
  /** The feature the request belongs to. */
  feature: AiFeature;
  /** The task of the request, inside its feature. */
  task: AiTask;
  /** The conversation with the model. */
  messages: AiRouterMessage[];
  /** The image the model analyses, when the task needs one. */
  image?: AiRouterImage;
  /** How hard the task is. It defaults to `LOW`. */
  complexity?: AiComplexity;
  /** The capabilities the model must have. They default to `["TEXT"]`. */
  capabilities?: AiCapability[];
  /** How fast the answer is needed. It defaults to `NORMAL`. */
  latency?: AiLatency;
  /** How good the answer has to be. It defaults to `NORMAL`. */
  quality?: AiQuality;
  /**
   * The JSON schema the model must answer with.
   *
   * When it is absent, the model answers with plain text.
   */
  jsonSchema?: Record<string, unknown>;
  /**
   * The schema that validates the answer.
   *
   * When it is present, the answer must be valid JSON that matches the
   * schema. An answer that does not match is an unusable answer, so the
   * router escalates to a stronger model.
   */
  schema?: z.ZodType<T>;
  /**
   * The extra condition the answer must satisfy.
   *
   * It is the business rule of the feature, for example a confidence
   * threshold. An answer that satisfies the schema but not this condition is
   * an unusable answer too.
   */
  accept?: (data: T) => boolean;
  /**
   * The condition that makes an answer usable but degraded.
   *
   * A degraded answer is kept: the router stops the escalation and returns
   * it, because a rough answer is better than no answer. It is the rule of
   * the features that accept a low confidence result after the stronger
   * models failed.
   */
  acceptDegraded?: (data: T) => boolean;
  /** The owner of the request, for the usage log. */
  userId?: string | null;
  /** The version of the prompt, for the usage log. */
  promptVersion?: string | null;
  /** The largest cost the request may reach, in US dollars. */
  maxCost?: number;
  /**
   * The estimated number of the tokens of the answer.
   *
   * It only has to be good enough to compare two models. It defaults to
   * 512.
   */
  expectedOutputTokens?: number;
};

/** Why a request failed. */
export type AiFailureReason =
  /** The feature has no policy for the task: the router never guesses. */
  | "NO_POLICY"
  /** No configured model satisfies the request. */
  | "NO_CANDIDATE"
  /** Every candidate is above the budget of the task. */
  | "BUDGET_EXCEEDED"
  /** The AI is switched off, by an operator or by the daily budget. */
  | "AI_DISABLED"
  /** The router itself failed before a model answered. */
  | "MODEL_UNAVAILABLE"
  /** The binding threw: the model was unreachable or refused the request. */
  | "PROVIDER_ERROR"
  /** The model answered, but the answer held no text. */
  | "EMPTY_RESPONSE"
  /** The model did not answer in time, or the request ran out of time. */
  | "TIMEOUT"
  /** The answer was not valid JSON. */
  | "INVALID_JSON"
  /** The answer did not match the schema of the task. */
  | "VALIDATION_FAILED";

/** The result of a routed inference. */
export type AiRouterResult<T> = {
  /** True when the answer satisfied the schema and the condition of the task. */
  success: boolean;
  /**
   * The answer of the model.
   *
   * It is `null` when the model never produced a usable answer.
   */
  data: T | null;
  /** The raw answer of the model, when there was one. */
  text: string | null;
  /** The model that produced the answer. */
  model: string | null;
  /** The tier the request was routed to. */
  tier: AiModelTier | null;
  /** The number of the model calls of the request. */
  attempts: number;
  /** True when the request left the first candidate of the ladder. */
  fallbackUsed: boolean;
  /** The estimated cost of the request, in US dollars. */
  estimatedCost: number;
  /** The cost of the request computed with the measured tokens. */
  actualCost: number | null;
  /** The number of the tokens of the input. */
  inputTokens: number;
  /** The number of the tokens of the answer. */
  outputTokens: number;
  /** The duration of the request, in milliseconds. */
  latencyMs: number;
  /**
   * True when the answer was accepted although it did not satisfy the
   * condition of the task.
   */
  degraded: boolean;
  /** Why the request failed, when it failed. */
  failureReason: AiFailureReason | null;
};

/** The router of the AI models. */
export interface AiModelRouter {
  /**
   * Run an inference and return its answer.
   *
   * The router never throws: a failure is a result, so the caller always
   * keeps its deterministic fallback.
   */
  run<T>(request: AiRouterRequest<T>): Promise<AiRouterResult<T>>;
}

/** The dependencies of the router. */
export type AiRouterDependencies = {
  /** The binding of Workers AI. */
  ai: Ai;
  /** The configuration of the routing. */
  config: AiConfig;
  /** The repository that records the usage. It may be absent. */
  usageRepository?: AiUsageRepository | null;
  /**
   * The gate that may switch the AI off. When it is absent, the models
   * always run.
   */
  gate?: AiGateCheck | null;
  /** The clock of the Worker. */
  now?: () => Date;
  /** The factory of the identifiers of the usage rows. */
  createId?: () => string;
};

/**
 * The estimated number of the tokens of the answer.
 *
 * The estimation is coarse on purpose: it only has to be good enough to
 * compare two models.
 */
const DEFAULT_OUTPUT_TOKENS = 512;

/**
 * The instruction that asks the model to answer with valid JSON.
 *
 * It is only used for the retry of a format, never for the first attempt.
 */
const FORMAT_RETRY_INSTRUCTION =
  "Your previous answer was not valid JSON for the requested schema. " +
  "Answer with JSON only, with every required field, and with nothing else.";

/**
 * Create the router of the AI models.
 */
export function createAiRouter(
  dependencies: AiRouterDependencies,
): AiModelRouter {
  const { ai, config } = dependencies;
  const usageRepository = dependencies.usageRepository ?? null;
  const gate = dependencies.gate ?? null;
  const now = dependencies.now ?? (() => new Date());
  const createId = dependencies.createId ?? (() => crypto.randomUUID());

  return {
    async run<T>(request: AiRouterRequest<T>): Promise<AiRouterResult<T>> {
      const startedAt = now();

      try {
        // A closed gate refuses the request before any model is chosen. The
        // refusal costs nothing, so it writes no usage row.
        if (gate && !(await gate.allows())) {
          return failure<T>({
            reason: "AI_DISABLED",
            attempts: 0,
            latencyMs: now().getTime() - startedAt.getTime(),
          });
        }

        return await runRequest<T>({
          request,
          ai,
          config,
          usageRepository,
          now,
          createId,
          startedAt,
        });
      } catch (error) {
        // The router never lets an internal failure reach the feature: the
        // feature keeps its deterministic fallback.
        logAttemptFailure(request, null, "MODEL_UNAVAILABLE", error);

        return failure<T>({
          reason: "MODEL_UNAVAILABLE",
          attempts: 0,
          latencyMs: now().getTime() - startedAt.getTime(),
        });
      }
    },
  };
}

/**
 * The context of one routed request.
 */
type RunContext<T> = {
  request: AiRouterRequest<T>;
  ai: Ai;
  config: AiConfig;
  usageRepository: AiUsageRepository | null;
  now: () => Date;
  createId: () => string;
  startedAt: Date;
};

/**
 * Run a request through the router.
 */
async function runRequest<T>(
  context: RunContext<T>,
): Promise<AiRouterResult<T>> {
  const { request, config, now, startedAt } = context;

  const policy = resolveAiPolicy(request.feature, request.task);

  if (!policy) {
    return failure<T>({
      reason: "NO_POLICY",
      attempts: 0,
      latencyMs: now().getTime() - startedAt.getTime(),
    });
  }

  const complexity = request.complexity ?? "LOW";
  const capabilities = request.capabilities ?? ["TEXT"];
  const latency = request.latency ?? "NORMAL";
  const quality = request.quality ?? "NORMAL";
  // The cost is estimated with the cap the model receives, so the ranking
  // and the budget match what the request can really spend.
  const outputTokens = maxOutputTokensOf(request);
  const inputTokens = estimateInputTokens(request);

  const tier = tierForComplexity(policy.tier, complexity);
  const routeRequest: AiRouteRequest = {
    feature: request.feature,
    task: request.task,
    complexity,
    capabilities,
    latency,
    quality,
    tier,
  };

  const candidates = selectAiCandidates(
    routeRequest,
    config.registry,
    candidateTiers(tier),
    inputTokens,
    outputTokens,
  );

  if (candidates.length === 0) {
    return failure<T>({
      reason: "NO_CANDIDATE",
      attempts: 0,
      latencyMs: now().getTime() - startedAt.getTime(),
    });
  }

  // The budget of the task is a multiple of the cost of the cheapest model
  // that satisfies the request. A model above the budget never runs.
  const referenceCost = candidates[0]?.estimatedCost ?? 0;
  const factor = AI_BUDGET_TIERS[policy.budget]?.costFactor ?? 1;
  const budgetCost = referenceCost * factor;
  const allowedCost =
    request.maxCost === undefined
      ? budgetCost
      : Math.min(budgetCost, request.maxCost);

  const allowed = candidates.filter(
    (candidate) => candidate.estimatedCost <= allowedCost,
  );

  if (allowed.length === 0) {
    return failure<T>({
      reason: "BUDGET_EXCEEDED",
      attempts: 0,
      latencyMs: now().getTime() - startedAt.getTime(),
    });
  }

  // The number of the models the request may try. The format retry of a
  // model does not consume a step: it is the same model, with a reminder.
  const maxSteps = Math.min(policy.maxAttempts, config.maxAttempts);
  let attempts = 0;
  let steps = 0;
  let lastOutcome: AttemptOutcome<T> | null = null;
  let degradedOutcome: AttemptOutcome<T> | null = null;
  let usedFormatRetry = false;

  // The request has one deadline for every attempt together, so a slow
  // ladder never holds the user longer than the configured duration.
  const deadline = startedAt.getTime() + config.deadlineMs;
  const timeLeft = () => deadline - now().getTime();

  for (const [index, candidate] of allowed.entries()) {
    // The loop stops when the policy has no more steps, or when the request
    // has no more calls to spend. The two bounds are different: a step is a
    // new model, and a call is any request to a model.
    if (steps >= maxSteps || attempts >= config.maxAttempts) {
      break;
    }

    if (timeLeft() <= 0) {
      break;
    }

    steps += 1;

    const outcome = await runAttempt<T>(
      context,
      candidate.model,
      candidate.estimatedCost,
      request.messages,
      timeLeft(),
    );

    attempts += 1;
    lastOutcome = outcome;

    if (outcome.usable) {
      return finalize<T>({
        context,
        outcome,
        attempts,
        fallbackUsed: index > 0,
        startedAt,
      });
    }

    // A degraded answer is kept, but it does not stop the escalation: a
    // stronger model may still answer better.
    if (outcome.degraded && !degradedOutcome) {
      degradedOutcome = outcome;
    }

    // A format error is retried once on the same model, because the model
    // answered something it was able to answer. The retry does not consume
    // a step of the ladder: the escalation stays possible.
    //
    // The retry is bounded by the attempts of the request: a request never
    // makes more model calls than it is allowed to.
    const canRetryFormat =
      !usedFormatRetry &&
      outcome.failureReason === "INVALID_JSON" &&
      attempts < config.maxAttempts &&
      timeLeft() > 0;

    if (canRetryFormat) {
      usedFormatRetry = true;

      const retry = await runAttempt<T>(
        context,
        candidate.model,
        candidate.estimatedCost,
        [
          ...request.messages,
          { role: "user", content: FORMAT_RETRY_INSTRUCTION },
        ],
        timeLeft(),
      );

      attempts += 1;
      lastOutcome = retry;

      if (retry.usable) {
        return finalize<T>({
          context,
          outcome: retry,
          attempts,
          fallbackUsed: index > 0,
          startedAt,
        });
      }

      if (retry.degraded && !degradedOutcome) {
        degradedOutcome = retry;
      }
    }
  }

  // The ladder is exhausted. A degraded answer is still better than no
  // answer, so it is returned with its flag.
  if (degradedOutcome) {
    return finalize<T>({
      context,
      outcome: degradedOutcome,
      attempts,
      fallbackUsed: attempts > 1,
      startedAt,
    });
  }

  const latencyMs = now().getTime() - startedAt.getTime();
  const fallbackUsed = attempts > 1;

  await recordUsage({
    context,
    success: false,
    model: lastOutcome?.model.id ?? null,
    tier,
    attempts,
    fallbackUsed,
    inputTokens,
    outputTokens: lastOutcome?.outputTokens ?? 0,
    estimatedCost: lastOutcome?.estimatedCost ?? 0,
    actualCost: lastOutcome?.actualCost ?? null,
    latencyMs,
    failureReason: lastOutcome?.failureReason ?? "MODEL_UNAVAILABLE",
  });

  return {
    success: false,
    data: lastOutcome?.data ?? null,
    text: lastOutcome?.text ?? null,
    model: lastOutcome?.model.id ?? null,
    tier,
    attempts,
    fallbackUsed,
    estimatedCost: lastOutcome?.estimatedCost ?? 0,
    actualCost: lastOutcome?.actualCost ?? null,
    inputTokens,
    outputTokens: lastOutcome?.outputTokens ?? 0,
    latencyMs,
    degraded: false,
    failureReason: lastOutcome?.failureReason ?? "MODEL_UNAVAILABLE",
  };
}

/**
 * The outcome of one call to a model.
 */
type AttemptOutcome<T> = {
  /** True when the answer satisfied the schema and the condition. */
  usable: boolean;
  /**
   * True when the answer is usable but degraded.
   *
   * A degraded answer stops the escalation: a rough answer is better than
   * no answer.
   */
  degraded: boolean;
  /** The parsed answer, when the model produced one. */
  data: T | null;
  /** The raw answer of the model. */
  text: string | null;
  /** The model that answered. */
  model: AiModelDefinition;
  /** The estimated cost of the call. */
  estimatedCost: number;
  /** The cost of the call computed with the measured tokens. */
  actualCost: number | null;
  /** The number of the tokens of the answer. */
  outputTokens: number;
  /** Why the call failed, when it failed. */
  failureReason: AiFailureReason | null;
};

/**
 * Run one call to a model.
 */
async function runAttempt<T>(
  context: RunContext<T>,
  model: AiModelDefinition,
  estimatedCost: number,
  messages: AiRouterMessage[],
  remainingMs: number,
): Promise<AttemptOutcome<T>> {
  const { request, ai, config } = context;

  const unusable = (
    reason: AiFailureReason,
    outputTokens = 0,
  ): AttemptOutcome<T> => ({
    usable: false,
    degraded: false,
    data: null,
    text: null,
    model,
    estimatedCost,
    actualCost: null,
    outputTokens,
    failureReason: reason,
  });

  // The call is bounded by the timeout of a call and by what is left of the
  // deadline of the request, whichever comes first.
  const waitMs = Math.max(0, Math.min(config.timeoutMs, remainingMs));
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(TIMED_OUT);
    }, waitMs);
  });

  let response: unknown;

  try {
    response = await Promise.race([
      ai.run(
        model.id,
        buildInput(request, messages) as unknown as Record<string, unknown>,
        {
          ...buildGatewayOptions(config.gatewayId),
          signal: controller.signal,
        },
      ),
      timeout,
    ]);
  } catch (error) {
    logAttemptFailure(request, model.id, "PROVIDER_ERROR", error);
    return unusable("PROVIDER_ERROR");
  } finally {
    clearTimeout(timer);
  }

  if (response === TIMED_OUT) {
    logAttemptFailure(request, model.id, "TIMEOUT", null);
    return unusable("TIMEOUT");
  }

  const text = readResponseText(response);
  const measuredOutput = readUsageOutput(response);

  if (!text) {
    // Only the keys of the answer are logged, never its content: they are
    // enough to tell a new response format apart from a silent model.
    logAttemptFailure(request, model.id, "EMPTY_RESPONSE", null, response);
    return unusable("EMPTY_RESPONSE", measuredOutput ?? 0);
  }

  const parsed = parseAnswer<T>(text, request);

  return {
    usable: parsed.usable,
    degraded: parsed.degraded,
    data: parsed.data,
    text,
    model,
    estimatedCost,
    actualCost: null,
    outputTokens: measuredOutput ?? estimateAiTokens(text),
    failureReason: parsed.failureReason,
  };
}

/** The marker of a call that did not answer in time. */
const TIMED_OUT = Symbol("AI_TIMED_OUT");

/** The longest error message a log line carries. */
const MAX_LOGGED_ERROR_CHARS = 200;

/**
 * Log why a call to a model failed.
 *
 * The line carries the feature, the task, the model, the reason and the
 * message of the error of the binding. It never carries a message of the
 * conversation, an image or an answer: a prompt can hold the health data of
 * a user.
 */
function logAttemptFailure<T>(
  request: AiRouterRequest<T>,
  model: string | null,
  reason: AiFailureReason,
  error: unknown,
  response?: unknown,
): void {
  const errorText =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : error === null || error === undefined
        ? null
        : String(error);

  console.warn(
    JSON.stringify({
      event: "ai_attempt_failed",
      feature: request.feature,
      task: request.task,
      model,
      reason,
      error: errorText ? errorText.slice(0, MAX_LOGGED_ERROR_CHARS) : null,
      responseKeys:
        response && typeof response === "object"
          ? Object.keys(response).slice(0, 10)
          : undefined,
    }),
  );
}

/**
 * The parsed answer of a model.
 */
type ParsedAnswer<T> = {
  usable: boolean;
  degraded: boolean;
  data: T | null;
  failureReason: AiFailureReason | null;
};

/**
 * Parse the answer of a model and validate it.
 */
function parseAnswer<T>(
  text: string,
  request: AiRouterRequest<T>,
): ParsedAnswer<T> {
  if (!request.schema) {
    return {
      usable: true,
      degraded: false,
      data: text as unknown as T,
      failureReason: null,
    };
  }

  let json: unknown;

  try {
    json = JSON.parse(stripJsonFence(text));
  } catch {
    return {
      usable: false,
      degraded: false,
      data: null,
      failureReason: "INVALID_JSON",
    };
  }

  const parsed = request.schema.safeParse(json);

  if (!parsed.success) {
    return {
      usable: false,
      degraded: false,
      data: null,
      failureReason: "VALIDATION_FAILED",
    };
  }

  if (request.accept && !request.accept(parsed.data)) {
    // A degraded answer is kept for the end of the ladder, but it does not
    // stop the escalation: a stronger model may still answer better.
    if (request.acceptDegraded?.(parsed.data)) {
      return {
        usable: false,
        degraded: true,
        data: parsed.data,
        failureReason: null,
      };
    }

    return {
      usable: false,
      degraded: false,
      data: parsed.data,
      failureReason: "VALIDATION_FAILED",
    };
  }

  return {
    usable: true,
    degraded: false,
    data: parsed.data,
    failureReason: null,
  };
}

/**
 * Build the input of the Workers AI call.
 */
function buildInput<T>(
  request: AiRouterRequest<T>,
  messages: AiRouterMessage[],
): Record<string, unknown> {
  // The messages of the attempt, not of the request: the retry of a format
  // adds a reminder, and the reminder used to be dropped here, so the retry
  // paid for the same prompt twice.
  const input: Record<string, unknown> = {
    messages: messages.map((message) => ({
      role: message.role,
      content: message.content,
    })),
  };

  // The answer is capped by the budget of the task, so a model never writes
  // more tokens than the feature shows.
  const maxTokens = maxOutputTokensOf(request);
  if (maxTokens > 0) {
    input["max_tokens"] = maxTokens;
  }

  if (request.jsonSchema) {
    input["response_format"] = {
      type: "json_schema",
      json_schema: {
        name: "aivo_answer",
        strict: true,
        schema: request.jsonSchema,
      },
    };
  }

  if (request.image) {
    input["image"] = request.image.base64;
  }

  return input;
}

/**
 * The largest answer of a request, in tokens.
 *
 * The request may lower the budget of its task, never raise it.
 */
function maxOutputTokensOf<T>(request: AiRouterRequest<T>): number {
  const budget = resolveAiPromptBudget(request.feature, request.task);
  const cap = budget?.maxOutputTokens ?? DEFAULT_OUTPUT_TOKENS;

  return request.expectedOutputTokens === undefined
    ? cap
    : Math.min(cap, request.expectedOutputTokens);
}

/**
 * Build the options of the Workers AI call.
 *
 * The gateway is optional: a deployment without a gateway still works, and
 * the router never fails because of a missing gateway.
 */
function buildGatewayOptions(
  gatewayId: string | null,
): { gateway?: { id: string } } {
  return gatewayId ? { gateway: { id: gatewayId } } : {};
}

/**
 * Read the text of a Workers AI response.
 */
export function readResponseText(response: unknown): string | null {
  if (typeof response === "string") {
    return nonEmpty(response);
  }

  if (!response || typeof response !== "object") {
    return null;
  }

  const record = response as {
    response?: unknown;
    result?: unknown;
    choices?: unknown;
  };

  // The classic models of Workers AI answer with `response`. With a JSON
  // schema, some of them answer with the object already parsed.
  const direct = textOf(record.response);
  if (direct) {
    return direct;
  }

  // The models with an OpenAI compatible output answer with a chat
  // completion: the text is the content of the message of the first choice.
  if (Array.isArray(record.choices)) {
    const choice = record.choices[0] as
      | { message?: { content?: unknown }; text?: unknown }
      | undefined;
    const content = textOf(choice?.message?.content) ?? textOf(choice?.text);

    if (content) {
      return content;
    }
  }

  // The REST shape wraps the answer in `result`.
  if (record.result !== undefined && record.result !== response) {
    return typeof record.result === "string"
      ? nonEmpty(record.result)
      : readResponseText(record.result);
  }

  return null;
}

/**
 * The text of a field of an answer.
 *
 * A string is kept as is, an object is serialized back to JSON, and anything
 * else is no text.
 */
function textOf(value: unknown): string | null {
  if (typeof value === "string") {
    return nonEmpty(value);
  }

  if (value && typeof value === "object" && !Array.isArray(value)) {
    return JSON.stringify(value);
  }

  return null;
}

function nonEmpty(value: string): string | null {
  return value.trim().length > 0 ? value : null;
}

/**
 * Read the number of the tokens of the answer, when the provider reported it.
 */
function readUsageOutput(response: unknown): number | null {
  const usage = (response as { usage?: Record<string, unknown> })?.usage;

  if (!usage) {
    return null;
  }

  const value = usage["completion_tokens"] ?? usage["output_tokens"];
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Remove the markdown fence of a JSON answer.
 *
 * Some models wrap the JSON in a code block, and the block is not part of
 * the contract of the task.
 */
export function stripJsonFence(text: string): string {
  // A reasoning model may think aloud before it answers. The thinking is not
  // part of the answer.
  const trimmed = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

  if (!trimmed.startsWith("```")) {
    return trimmed;
  }

  return trimmed
    .replace(/^```[a-zA-Z]*\n?/, "")
    .replace(/```$/, "")
    .trim();
}

/**
 * Estimate the number of the tokens of the input of a request.
 */
function estimateInputTokens<T>(request: AiRouterRequest<T>): number {
  const text = request.messages
    .map((message) => message.content)
    .join("\n");

  return estimateAiTokens(text);
}

/**
 * Build the result of a successful request and record its usage.
 */
async function finalize<T>(params: {
  context: RunContext<T>;
  outcome: AttemptOutcome<T>;
  attempts: number;
  fallbackUsed: boolean;
  startedAt: Date;
}): Promise<AiRouterResult<T>> {
  const { context, outcome, attempts, fallbackUsed, startedAt } = params;
  const { request, now } = context;

  const latencyMs = now().getTime() - startedAt.getTime();
  const inputTokens = estimateInputTokens(request);
  const actualCost = estimateAiCost(
    outcome.model,
    inputTokens,
    outcome.outputTokens,
  );

  await recordUsage({
    context,
    success: true,
    model: outcome.model.id,
    tier: outcome.model.tier,
    attempts,
    fallbackUsed,
    inputTokens,
    outputTokens: outcome.outputTokens,
    estimatedCost: outcome.estimatedCost,
    actualCost,
    latencyMs,
    failureReason: null,
  });

  return {
    success: true,
    data: outcome.data,
    text: outcome.text,
    model: outcome.model.id,
    tier: outcome.model.tier,
    attempts,
    fallbackUsed,
    estimatedCost: outcome.estimatedCost,
    actualCost,
    inputTokens,
    outputTokens: outcome.outputTokens,
    latencyMs,
    degraded: outcome.degraded,
    failureReason: null,
  };
}

/**
 * Build the result of a failed request.
 */
function failure<T>(params: {
  reason: AiFailureReason;
  attempts: number;
  latencyMs: number;
}): AiRouterResult<T> {
  return {
    success: false,
    data: null,
    text: null,
    model: null,
    tier: null,
    attempts: params.attempts,
    fallbackUsed: false,
    estimatedCost: 0,
    actualCost: null,
    inputTokens: 0,
    outputTokens: 0,
    latencyMs: params.latencyMs,
    degraded: false,
    failureReason: params.reason,
  };
}

/**
 * Record the usage of a request.
 *
 * A failed write never breaks the inference the user asked for: the usage is
 * an observation, not a contract.
 */
async function recordUsage<T>(params: {
  context: RunContext<T>;
  success: boolean;
  model: string | null;
  tier: AiModelTier | null;
  attempts: number;
  fallbackUsed: boolean;
  inputTokens: number;
  outputTokens: number;
  estimatedCost: number;
  actualCost: number | null;
  latencyMs: number;
  failureReason: AiFailureReason | null;
}): Promise<void> {
  const { context } = params;
  const repository = context.usageRepository;

  if (!repository) {
    return;
  }

  try {
    await repository.createUsage({
      id: context.createId(),
      userId: context.request.userId ?? null,
      feature: context.request.feature,
      task: context.request.task,
      modelTier: params.tier ?? "UNKNOWN",
      model: params.model ?? "none",
      attempts: params.attempts,
      fallbackUsed: params.fallbackUsed,
      inputTokens: params.inputTokens,
      outputTokens: params.outputTokens,
      estimatedCost: params.estimatedCost,
      actualCost: params.actualCost,
      latencyMs: params.latencyMs,
      success: params.success,
      failureReason: params.failureReason,
      promptVersion: context.request.promptVersion ?? null,
      now: context.now().toISOString(),
    });
  } catch {
    // The usage is an observation: a failed write never breaks the answer.
  }
}
