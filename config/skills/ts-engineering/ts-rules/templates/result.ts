// Recommended Result shape, plus the ValidationError a parsing library returns.
//
// Copy/adapt wherever a function has an expected failure: return Result<T, E> with a
// closed E union instead of throwing. Throw only for programmer bugs.

export type Ok<T> = { readonly ok: true; readonly value: T };
export type Err<E> = { readonly ok: false; readonly error: E };
export type Result<T, E> = Ok<T> | Err<E>;

export function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

export function err<E>(error: E): Err<E> {
  return { ok: false, error };
}

// A schema or codec library: E is the list of everything wrong with the input.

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
  readonly path: Path;
  readonly code: ErrorCode;
  readonly message: string;
};

export type ParseResult<T> = Result<T, readonly ValidationError[]>;

// Use a closed ErrorCode union (not a free-form string-only error).
