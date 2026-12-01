# Deserializing

From [Errors and untrusted input](../SKILL.md#errors-and-untrusted-input), for serde at a boundary.

- `#[serde(try_from = "Raw")]` on the validated type, so serde can't skip the check.
- Deserialize into a typed struct, never by indexing `serde_json::Value` (`v["typo"]` is `Null`).
- A config file adds `#[serde(deny_unknown_fields)]` (not with `flatten`): serde ignores unknown keys.
