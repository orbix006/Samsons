/**
 * Class name merge utility placeholder.
 *
 * Can be upgraded to `clsx` + `tailwind-merge` when UI dependencies are added.
 */
export function cn(
  ...inputs: Array<string | false | null | undefined>
): string {
  return inputs.filter(Boolean).join(" ");
}
