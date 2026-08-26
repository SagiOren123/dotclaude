# Research Briefs

Dispatched by step 3 of [SKILL.md](SKILL.md). Every agent is
`Agent(subagent_type: "general-purpose", model: "haiku")`, all launched in one message so they run
concurrently.

Paste into every brief, above the agent's own section:

> **Trip:** `<intake summary — dates, bases, party, mode, budget band, pace, constraints>`
> **Today's date:** `<date>`
> You are researching one slice of this trip. Use WebSearch and WebFetch. Report findings only —
> write no files, edit nothing, book nothing. Return the output contract below and nothing else.

## The output contract

Every agent returns the same thing. One flat list — no prose preamble, no summary paragraph, no
recommendations the brief didn't ask for.

```
## <agent name>

- fact: <one sentence, specific, with the number in it>
  source: <url>
  confidence: high | medium | low
  volatile: true | false
```

- **`confidence: high`** — stated on the operator's own site or an official tourism board.
  **`medium`** — a reputable secondary source, or two blogs agreeing. **`low`** — one blog, a forum
  post, or a figure the agent reasoned out rather than read.
- **`volatile: true`** on anything that can change without notice: prices, opening hours, seasonal
  schedules, availability, ferry and shuttle timetables. These render with a `verify` badge.
- **No source, no fact.** An agent that cannot find something reports
  `- fact: not found — <what was searched>` rather than filling the gap from memory. A confident
  invented drive time is the single worst failure this skill has, because it is the one the
  traveller acts on without checking.

## logistics

Flights or trains in and out on the given dates: which carriers fly the route, rough fare band for
the season, journey time. Airport → first base transfer: every option with cost and duration. Local
transit passes: what exists, what it covers, whether it's worth it for this length of stay. If the
trip is **car**: rental desks at the arrival airport, rough daily rate, whether an IDP is required
for the traveller's licence, fuel type and rough price, tolls and any vignette. If **no car**:
intercity connections between the bases with frequency and duration.

## lodging

For each base: which neighbourhoods suit this party and pace, and why in one line. Then 2–3 concrete
properties per base inside the budget band, each with a rough nightly rate, and **how far ahead this
destination fills up for these dates**. Flag festivals or events on the dates that spike prices.
If the trip is car: note whether the property has parking and what it costs.

## sights

The attractions that fit the stated interests. For each: opening hours, **which day it closes**,
ticket price, and — critically — whether entry is timed and how far ahead it sells out. Separate
what genuinely needs booking from what you walk into. Note anything closed for renovation on the
dates, and any free-entry day. Public holidays that close things go to `context`; flag them here if
they hit a headline sight.

## legs

The distance and duration between every consecutive location the trip visits, **in the mode chosen
at intake**. Car: driving distance in km and typical duration including traffic at the hour it'd be
driven, plus parking at the destination — where, cost, whether it fills. Transit: the actual
connection, line and frequency, total door-to-door time including the walk. Walking legs under
~2km: duration and whether the route is steep. Include the airport → base leg and the base → airport
leg on the last day. Where a leg is a common route, say if a scenic alternative exists and what it
costs in extra time.

## context

Weather for the **actual dates** — typical high, low, rain days, and daylight hours (a 4:30pm sunset
reshapes a day). Currency and rough rate, whether cards are taken everywhere. Plug type and voltage.
SIM or eSIM options. Tipping norms. Any travel advisory, strike, or seasonal hazard. Public
holidays falling on the dates and what closes. Emergency number.

## hikes

Only dispatched when hiking is an interest. For each candidate trail: distance, **elevation gain**,
realistic duration for the stated pace, difficulty, and loop vs out-and-back. Trailhead: where to
park, whether the lot fills and by what time, and whether a shuttle is required. Permits or
reservations and how far ahead they go. Season — snow, water crossings, closure dates, wildfire or
heat risk for these dates. Water availability and whether the route is exposed. Prefer the trail
that suits the party over the famous one, and say which is which.

## Day density

How many anchors a day gets is the one judgement call that shapes every itinerary the skill
produces, and it is not a research question — it's a taste question about how the traveller likes to
travel. It belongs to whoever owns this skill, so it is written down here rather than left to the
model's mood.

<!-- TODO(sagi): fill in the pace → density rule. Something like:
       packed  → N anchors/day, max travel time per day, slack between anchors
       slow    → N anchors/day, ...
     Consider: does a hike count as one anchor or eat the whole day? Does the arrival
     day get a reduced count? What's the ceiling on total leg time before a day is
     overstuffed regardless of anchor count? -->

Until that rule is filled in, the assembly step states the density it chose and why, and asks the
traveller to confirm before writing the file.
