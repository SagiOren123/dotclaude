---
name: trip-planner
description: Plan a trip end to end — interview for dates, budget, pace and interests, fan the research out to parallel Haiku agents, then build a self-contained responsive HTML itinerary carrying per-leg travel times, hike stats, advance-booking deadlines and Google Maps links. Use when the user wants to plan a trip, build an itinerary, or work out what to do in a destination.
---

# Trip Planner

Turns a destination and some dates into one HTML file the traveller can open on a phone at the
trailhead with no signal: every day laid out, every leg carrying its distance and duration, every
booking that has a deadline listed before the deadline passes.

The research is not done here. This file is the **orchestrator** — it interviews, dispatches, and
assembles. The research briefs live in [RESEARCH.md](RESEARCH.md) and run in parallel Haiku
subagents; the page shape lives in [template.html](template.html).

**Blast radius:** writes exactly one HTML file, and spends tokens on the research fan-out gated at
step 2. The subagents make outbound web requests. Nothing is booked, paid, sent, or reserved.

**Escape hatch:** if departure is inside ~72 hours, or the research turns up an active advisory,
seasonal closure, or strike that puts the trip itself in question — stop and say so. A day-by-day
page is the wrong artifact when the live question is whether to go at all.

## 1. Interview

Ask **one question at a time**, in this order. The order is not cosmetic: each answer narrows the
research that follows, and the car question decides how every leg in the file gets measured.

1. **Dates and duration** — exact dates if they have them, month and length if not.
2. **Origin and destination(s)** — where they fly from, and whether it's one base or several.
3. **Car or no car** — the fork. Drive legs and transit legs are researched differently and the
   whole `legs` brief branches on this. Ask it before anything expensive runs.
4. **Budget band** — shoestring / mid / no real ceiling. One word is enough.
5. **Pace** — packed, or two things a day and a long lunch.
6. **Interests** — and name hiking explicitly as an option, since a yes adds an agent.
7. **Hard constraints** — mobility, diet, travelling with kids, visa or passport limits.

Look facts up, never ask for them. Currency, plug type, visa rules, whether the metro reaches the
airport — all of that is the agent's job. Asking the traveller a question a search answers spends
their attention on the one thing they cannot delegate: what they want.

**Done when** you can state the trip back in three sentences and the traveller agrees.

## 2. Checkpoint — before spending

State the three-sentence summary, then the exact list of agents about to run, then **wait**. This is
the only step that commits real spend, and the only chance to catch a wrong base city before six
agents research it.

**AFK path:** dispatch the default set (everything except `hikes`), and put a line at the top of the
finished file naming what was assumed.

**Done when** the traveller has answered, or the AFK path is taken and recorded.

## 3. Dispatch the research

Launch every agent **in a single message** so they run concurrently — one message with six tool
calls, not six messages. Each is `Agent(subagent_type: "general-purpose", model: "haiku")` and gets
its brief verbatim from [RESEARCH.md](RESEARCH.md), with the intake summary pasted in.

| Agent | Owns | Dispatch when |
|---|---|---|
| `logistics` | Flights or trains in and out, airport transfer, transit passes, car rental | always |
| `lodging` | Neighbourhoods, 2–3 concrete stays per base, booking lead time | always |
| `sights` | Attractions — hours, **closure days**, ticket price, whether timed entry sells out | always |
| `legs` | Distance and duration between consecutive locations in the chosen mode, plus parking | always |
| `context` | Weather for the actual dates, currency, plugs, SIM, tipping, advisories, public holidays | always |
| `hikes` | Trailheads, distance, elevation gain, duration, difficulty, permits, season and snow | hiking is an interest |

Agents **report only** — they write no files. Every one returns the same contract, defined once in
[RESEARCH.md](RESEARCH.md).

**Done when** every dispatched agent has reported, and any agent that came back empty on its core
question has been re-dispatched once with a narrower brief.

## 4. Assemble the page

Fill [template.html](template.html) from the merged findings. Five rules decide whether the file can
be trusted at 7am in a rental car:

- **Cite inline.** Every load-bearing fact carries its source link where it's stated.
- **Badge the volatile.** Anything the agents marked `volatile` — prices, hours, availability —
  renders with a `verify` badge and the date the research ran.
- **Gaps stay gaps.** A leg with no distance found renders as an explicit unknown. Never estimate a
  drive time and present it as researched; a wrong 40 minutes is worse than a blank.
- **Build the Maps links, don't search for them.** Construct from the URL API:
  - place → `https://www.google.com/maps/search/?api=1&query=<url-encoded name>`
  - leg → `https://www.google.com/maps/dir/?api=1&origin=<a>&destination=<b>&travelmode=driving|transit|walking`
  URL-encode both endpoints. A hike's leg link points at the **trailhead parking**, not the summit.
- **Sort bookings by deadline.** The earliest deadline is the first row, and anything already inside
  its lead time is flagged at the top of the section.

Write to the path the traveller named. If they named none, ask. **AFK path:**
`./<destination>-<start-date>.html` in the current directory, and say where it went.

**Done when** the file opens in a browser, every day has legs between its activities, and the
bookings table is sorted by deadline.

## 5. Revise

Feedback on one day does not re-run the fan-out. Swap an activity from what the `sights` agent
already returned; only re-dispatch an agent when the change asks a question nobody researched — a
new base city, a new date, a mode change from car to transit.

**Done when** the changed day is right and the legs around it have been recomputed, since moving one
stop changes the two legs either side of it.
