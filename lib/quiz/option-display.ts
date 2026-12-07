/** Generated enumeration multiple-choice options store the original items separated by newlines. */
export function displayEnumerationOption(value: string): string {
  return value.split(/\r?\n/).join(", ");
}
