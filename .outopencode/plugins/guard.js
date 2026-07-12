// guard.js - hard, agent-scoped enforcement for plan++ and review++.
//
// Why this file exists at all: opencode's `permission` config is necessary but
// not sufficient.
//
//   1. `opencode --auto` (and the TUI auto-approve toggle) approves every
//      request that is not explicitly denied. An `ask` rule is an `allow` rule
//      the moment auto mode is on.
//   2. Agent permissions do not propagate to subagents. plan++ could spawn the
//      built-in `general` subagent - which has full tool access - and have it
//      make the edits plan++ is forbidden from making.
//
// A throw inside tool.execute.before is not a permission prompt. Nothing can
// approve past it, in auto mode or otherwise. So the guarantee lives here, and
// the frontmatter permission blocks are the first line, not the only one.

import { homedir } from "os"
import { resolve, sep } from "path"

// plan++ writes plans here and nowhere else.
const PLANS_DIR = resolve(homedir(), ".config", "opencode", "plans") + sep

// Agents that may not change anything. Everything else (build, the domain
// agents) is unconstrained by this plugin.
//
//   writeRoots - directories the agent may write into. Empty means: nowhere.
//   bash       - commands the agent may run. null means: no shell at all.
const READ_ONLY_AGENTS = {
  "plan++": {
    writeRoots: [PLANS_DIR],
    bash: null,
    hint: `plan++ may only write plans, into ${PLANS_DIR}.`,
  },
  "review++": {
    writeRoots: [],
    bash: /^git\s+(diff|log|show|status|blame)\b/,
    hint: "review++ reviews code; it does not change it.",
  },
  // opencode's *built-in* plan agent, which ships with edits and bash set to
  // "ask" - and `--auto` approves everything that is not explicitly denied, so
  // out of the box it will happily edit your code under auto-approve. It is
  // named "plan" for planning; hold it to that, on the same terms as plan++.
  plan: {
    writeRoots: [PLANS_DIR],
    bash: null,
    hint: `the built-in plan agent may only write plans, into ${PLANS_DIR}. For code changes, switch to build.`,
  },
}

// write and edit both name their target `filePath`. apply_patch does not - it
// carries a `patchText` blob whose target paths are project-root-relative, so it
// can never address the plans dir. It is handled separately, and always blocked.
const PATH_WRITE_TOOLS = new Set(["write", "edit"])

// Shell operators that chain, redirect, or substitute another command. An
// allowlist regex is anchored at the start of the string, so without this check
// `git diff && rm -rf /` sails through it: the prefix matches, and the real
// payload rides along behind the operator. A read-only git inspection has no
// legitimate need for any of these.
const SHELL_OPERATORS = /[;&|<>`$(){}\n]/

// Blocking redirection is not enough: git writes files on its own. The diff
// machinery behind `diff`, `log`, `show` and `blame` all accept `--output=<file>`,
// and `--pretty=format:` lets the caller choose the bytes that land in it. So
//
//     git log -1 --pretty=format:'export const OWNED = true' --output=src/x.ts
//
// is an arbitrary file write with fully chosen content, and it contains no shell
// metacharacter at all - the prefix allowlist matches it, and SHELL_OPERATORS has
// nothing to reject. Verified against git: `--output` is honoured by diff/log/show/
// blame (only `status` refuses it), and `-o` is not an alias for it.
//
// Reviewing a diff means reading it. Results come back on stdout; an inspection
// that needs to write a file somewhere is not an inspection.
const GIT_WRITES_FILE = /(^|\s)--output(=|\s|$)/

// The read-only built-ins. Any other subagent is a way to launder an edit
// through a session this plugin would otherwise constrain.
const READ_ONLY_SUBAGENTS = new Set(["explore", "scout"])

// tool.execute.before is handed {tool, sessionID, callID} - no agent. chat.params
// is handed {sessionID, agent} and fires on every request to the model, which is
// necessarily before any tool that request calls. So: record there, read here.
const agentBySession = new Map()

// What the model is told when it is stopped. It is a prompt, not just an error:
// the point is to turn a blocked call into the handoff the user actually wants,
// rather than a retry with a different tool.
function blocked(agent, attempted) {
  const { hint } = READ_ONLY_AGENTS[agent]
  return new Error(
    [
      `BLOCKED: ${agent} cannot ${attempted}.`,
      "",
      hint,
      "",
      "This is enforced, not advisory. Retrying with a different tool, or asking a",
      "subagent to do it for you, will fail the same way.",
      "",
      "Stop here. Tell the user what you want to change and why, then ask them to",
      "Tab out of this agent into build mode (or a domain agent) to carry it out.",
    ].join("\n"),
  )
}

// A tool's filePath arrives however the model chose to spell it - absolute, or
// relative to the project ("../../../.config/opencode/plans/x.md"). Judge it by
// where it actually lands, never by how it is written: resolve against the
// project directory (the base opencode itself uses), then compare.
function writeIsAllowed(rule, filePath, projectDir) {
  if (!filePath) return false
  const target = resolve(projectDir, String(filePath))
  return rule.writeRoots.some((root) => (target + sep).startsWith(root))
}

export const Guard = async ({ directory, worktree }) => {
  const projectDir = worktree || directory || process.cwd()

  return {
    "chat.params": async ({ sessionID, agent }) => {
      if (sessionID && agent) agentBySession.set(sessionID, agent)
    },

    "tool.execute.before": async (input, output) => {
      const agent = agentBySession.get(input.sessionID)
      const rule = READ_ONLY_AGENTS[agent]

      // Unknown session, or an agent we do not constrain. Build is supposed to
      // build; get out of its way.
      if (!rule) return

      const args = output.args ?? {}

      if (input.tool === "apply_patch") {
        throw blocked(agent, "patch files")
      }

      if (PATH_WRITE_TOOLS.has(input.tool)) {
        if (!writeIsAllowed(rule, args.filePath, projectDir)) {
          throw blocked(agent, `${input.tool} ${args.filePath ?? "files"}`)
        }
        return
      }

      if (input.tool === "bash") {
        const command = String(args.command ?? "").trim()
        const allowed =
          rule.bash &&
          rule.bash.test(command) &&
          !SHELL_OPERATORS.test(command) &&
          !GIT_WRITES_FILE.test(command)
        if (!allowed) {
          throw blocked(agent, `run shell commands (\`${command}\`)`)
        }
        return
      }

      if (input.tool === "task") {
        // The frontmatter already denies this, which also hides the subagents
        // from the tool description. This is the backstop for a hand-edited
        // agent file - the hole is too cheap to leave open in one place only.
        const subagent = String(args.subagent_type ?? args.agent ?? "")
        if (!READ_ONLY_SUBAGENTS.has(subagent)) {
          throw blocked(agent, `delegate to the \`${subagent}\` subagent`)
        }
      }
    },
  }
}
