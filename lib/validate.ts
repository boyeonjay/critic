export const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)

/** Reads a text field, normalising the CRLF line breaks that forms submit. */
export function readText(form: FormData, name: string) {
  const value = form.get(name)
  return typeof value === 'string' ? value.replace(/\r\n?/g, '\n') : ''
}

/** Counts characters the way Postgres char_length does. */
export const isLength = (value: string, min: number, max: number) =>
  [...value.trim()].length >= min && [...value].length <= max
