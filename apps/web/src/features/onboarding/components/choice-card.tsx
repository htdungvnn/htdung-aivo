"use client";

/**
 * A selectable option.
 *
 * The option is a real radio input so that it is reachable with the keyboard
 * and announced correctly by a screen reader. The input covers the card and
 * stays transparent, so a click anywhere on the card selects the option. The
 * selected state is shown with a filled dot and a background, never with
 * colour alone.
 */
export function ChoiceCard({
  label,
  description,
  selected,
  onSelect,
  name,
  testId,
}: {
  label: string;
  description?: string;
  selected: boolean;
  onSelect: () => void;
  name: string;
  testId?: string;
}) {
  return (
    <label
      className={`relative flex cursor-pointer items-start gap-3 rounded-[var(--radius-card)] border p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
        selected
          ? "border-brand bg-mist"
          : "border-line bg-surface hover:border-brand/35 hover:bg-mist/50"
      }`}
    >
      <input
        checked={selected}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
        data-testid={testId}
        name={name}
        onChange={onSelect}
        type="radio"
        value={label}
      />
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
          selected ? "border-brand" : "border-line"
        }`}
      >
        {selected ? (
          <span className="h-2.5 w-2.5 rounded-full bg-brand" />
        ) : null}
      </span>
      <span className="min-w-0">
        <span className="block text-[1.0625rem] font-semibold text-ink">
          {label}
        </span>
        {description ? (
          <span className="mt-1 block text-[0.9375rem] leading-relaxed text-muted">
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}
