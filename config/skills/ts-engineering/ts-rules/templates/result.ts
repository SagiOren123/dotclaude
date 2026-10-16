/** Recommended Result + ValidationError shape.
 *
 * Copy/adapt when a library returns structured success|failure instead of
 * throwing for expected validation errors.
 */

export type PathSegment = string | number;
export type Path = readonly PathSegment[];

export type ErrorCode =
  | 'invalid_type'
  | 'too_small'
  | 'too_big'
  | 'invalid_literal'
  | 'unrecognized_keys'
  | 'invalid_union'
  | 'custom';

export type ValidationError = {
  path: Path;
  code: ErrorCode;
  message: string;
};

export type Ok<T> = { ok: true; value: T };
export type Err = { ok: false; errors: readonly ValidationError[] };
export type Result<T> = Ok<T> | Err;

export function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

export function err(errors: readonly ValidationError[]): Err {
  return { ok: false, errors };
}

// Use a closed ErrorCode union (not a free-form string-only error).
// Throw only for programmer bugs.
