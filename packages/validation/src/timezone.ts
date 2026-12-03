import { z } from "zod";

/**
 * The time zone of the user.
 *
 * A day belongs to the user and not to the server, so the client sends the
 * time zone it reads and the server resolves the hour of the day with it.
 * The value must be a known IANA name, because `Intl` throws on an unknown
 * one.
 *
 * The schema lives here so that every endpoint validates the timezone the
 * same way: a name `nutrition` accepts must never be one `dashboard` refuses.
 */
export const ianaTimeZoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine((value) => {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }, "The timezone must be a known IANA timezone name.");
