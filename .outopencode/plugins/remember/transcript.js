// Reading an opencode session into a transcript the summarizer can read.
//
// This is the part of the plugin that knows the SDK's wire shape, and it is the
// part that was wrong for the whole life of the port: it called
// client.session.message.list(), which does not exist (the method is
// session.messages()), so every save threw a TypeError into a bare `catch {}`
// and a 100-message session produced no memory and no error.
//
// It lives behind its own seam so that failure mode is reachable by a test that
// calls it, rather than by a test that greps this file for the method name.

/**
 * The SDK returns Array<{ info: Message, parts: Part[] }>. Both the message and
 * its parts are plain objects - there is no `.data` envelope to unwrap, and the
 * method is session.messages(), not session.message.list().
 */
export async function listMessages(client, sessionId) {
  const res = await client.session.messages({ path: { id: sessionId } })
  return res.data ?? []
}

/** A completed tool call, rendered as one line of transcript. */
function renderTool(part) {
  const input = part.state.input ?? {}
  if (part.tool === "read") {
    return `[TOOL: Read ${String(input.filePath ?? "?").split("/").pop()}]`
  }
  if (part.tool === "bash") {
    return `[TOOL: Bash \`${String(input.command ?? "?").slice(0, 80)}\`]`
  }
  return `[TOOL: ${part.tool}]`
}

/**
 * Turn the SDK's messages into a transcript plus the counts saveSession gates on.
 *
 * Pure: hand it the shape the SDK returns and it returns the shape saveSession
 * needs. If this parse is wrong, humanCount comes back 0 and saveSession bails -
 * which is precisely what "memory silently does nothing" looked like.
 */
export function buildTranscript(sessionId, messages) {
  const exchanges = []
  let humanCount = 0
  let agentCount = 0

  for (const msg of messages) {
    const role = msg.info?.role
    if (!role) continue

    const texts = []
    for (const part of msg.parts ?? []) {
      if (part.type === "text" && part.text) {
        texts.push(part.text)
      } else if (part.type === "tool" && part.state?.status === "completed") {
        texts.push(renderTool(part))
      }
    }

    if (texts.length === 0) continue
    const speaker = role === "user" ? "HUMAN" : "AGENT"
    exchanges.push(`\n[${speaker}]\n${texts.join("\n")}\n${"-".repeat(40)}`)
    if (speaker === "HUMAN") humanCount++
    else agentCount++
  }

  return {
    exchanges: `Session: ${sessionId}\n${"=".repeat(60)}\n${exchanges.join("\n")}`,
    humanCount,
    agentCount,
    total: messages.length,
  }
}

export async function extractSession(client, sessionId) {
  try {
    return buildTranscript(sessionId, await listMessages(client, sessionId))
  } catch (err) {
    return { exchanges: "", humanCount: 0, agentCount: 0, total: 0, error: err.message }
  }
}

/** Keep a transcript inside a byte budget, newest end first. */
export function truncateToBytes(exchanges, maxBytes) {
  if (!maxBytes || maxBytes <= 0) return exchanges
  const bytes = new TextEncoder().encode(exchanges)
  if (bytes.length <= maxBytes) return exchanges
  const kept = bytes.slice(-maxBytes)
  return (
    `[NOTE: transcript truncated to last ${maxBytes} of ${bytes.length} bytes]\n\n` +
    new TextDecoder().decode(kept)
  )
}
