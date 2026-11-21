import type { CopyDescriptor } from "@aivo/types";
import { z } from "zod";

/**
 * The validation of a copy descriptor.
 *
 * A copy descriptor is the shape every sentence of the interface travels in:
 * the key of the sentence and the numbers it is based on. The API never
 * returns a sentence, so it never returns a bare string of prose.
 */
export const copyDescriptorSchema: z.ZodType<CopyDescriptor> = z.object({
  key: z.string().min(1),
  vars: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
});

/** The validation of a list of copy descriptors. */
export const copyDescriptorListSchema = z.array(copyDescriptorSchema);
