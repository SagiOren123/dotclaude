# Cursor Rules

Rules formatted for Cursor IDE (`.cursor/rules/`). These mirror the ECC common and language rules but use Cursor's MDC format and flat naming convention.

## ECC Cursor Rules

Source: `repos/everything-claude-code/.cursor/rules/`
45 files covering common rules + TypeScript, Python, Go, Kotlin, Swift, PHP.

### Common (flat files)

| File | Covers |
|---|---|
| common-agents.md | Agent orchestration |
| common-coding-style.md | Universal coding style |
| common-development-workflow.md | Full development pipeline |
| common-git-workflow.md | Git conventions |
| common-hooks.md | Hook system |
| common-patterns.md | Common design patterns |
| common-performance.md | Model selection, context management |
| common-security.md | Security checklist |
| common-testing.md | Testing requirements |

### Language-Specific

Each language has 5 files: `<lang>-coding-style.md`, `<lang>-hooks.md`, `<lang>-patterns.md`, `<lang>-security.md`, `<lang>-testing.md`

| Language | Files |
|---|---|
| TypeScript | `typescript-*.md` (5 files) |
| Python | `python-*.md` (5 files) |
| Go | `golang-*.md` (5 files) |
| Kotlin | `kotlin-*.md` (5 files) |
| Swift | `swift-*.md` (5 files) |
| PHP | `php-*.md` (5 files) |

Path: `repos/everything-claude-code/.cursor/rules/`

## WebGPU Cursor Rules

Source: `repos/webgpu-claude-skill/.cursor/rules/`
5 WebGPU-specific `.mdc` rule files.

| File | Covers |
|---|---|
| compute-shaders.mdc | WebGPU compute shader patterns |
| device-loss-and-limits.mdc | GPU device loss handling and limits |
| post-processing.mdc | Post-processing pipeline patterns |
| webgpu-threejs-tsl.mdc | Three.js TSL (Texture Shading Language) integration |
| wgsl-integration.mdc | WGSL shader integration patterns |

Path: `repos/webgpu-claude-skill/.cursor/rules/`

## Note

Cursor rules are mirrors/adaptations of ECC rules for a different IDE. If you use Claude Code (not Cursor), prefer the ECC common and language rules instead.
