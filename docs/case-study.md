# API Monitor: case study (Real Data's yet to be filled)

**Role:** sole designer and developer. **Stack:** React, TypeScript, Express, PostgreSQL, Prisma. **Live:** [[site]] · **Code:** github.com/logeshchandrasekar/api-monitor

## The problem

When an API goes down, the first person to notice is usually a customer. Monitoring tools exist, but a small team wants three things from them: a clear answer to "is it up?", **no false alarms** from one slow response, and a record that explains what happened afterwards. I built a focused version of that to learn how such systems fail, not only how they are used.

## The solution

API Monitor checks each endpoint on a schedule and stores every result. A small state machine turns checks into states (Pending, Healthy, Degraded, Down); three consecutive failures open an incident and queue an email; the first success after that resolves it and sends a recovery email. A dashboard shows 24 hours of checks at a glance, and analytics (average, p95, uptime) show the history.

It runs as one always-on API process (the scheduler, the check runner and the email dispatcher live inside it), a React site on Vercel, and PostgreSQL on Render. Vercel proxies `/api` to the API so the session cookie is first-party.

## The three hardest problems

### 1. Making a server that fetches user-supplied URLs safe (SSRF)

**Problem.** The product's whole job is to request addresses that users type. Left alone, a user can make my server call `localhost`, my private network or the cloud metadata address (`169.254.169.254`, which can hand out credentials).

**What made it hard.** Blocking the string `localhost` is not enough. The same address can be written as `2130706433`, `0x7f.1`, `017700000001`, `[::ffff:127.0.0.1]`, or as a **name** that resolves to a private address, or it can be reached by a public address that **redirects** to a private one. A name can also resolve to a public address when checked and a private one a moment later (DNS rebinding).

**Solution.** Only `http` and `https`; no credentials in the URL; a table of blocked ranges for IPv4 and IPv6 (a Phase 9 review found nine IPv6 ranges I had missed and fixed them); DNS is resolved **inside the connection step**, and **every** resolved address is checked, so there is no gap to rebind through; redirects are followed manually, at most five, and **each hop is validated again**; response bodies are capped at 1 MB; and in production the server refuses to start if the escape hatch used for local development is switched on.

**Proof.** Table-driven unit tests for the address parser, a hardening test suite, and [[18]] bypass attempts run against the **live deployment** by a script, all refused. The review is in `docs/security.md`.

### 2. A scheduler that never checks the same monitor twice

**Problem.** Many monitors are due at once, the work takes time, and the process can restart in the middle. Per-monitor timers would stampede at startup and lose state on restart; and a second process (even briefly, during a deploy) must not run the same check twice.

**Solution.** One tick every 15 seconds. Each tick claims due monitors in a single transaction:

```sql
SELECT id FROM monitors
WHERE "isPaused" = false AND "nextCheckAt" <= now()
ORDER BY "nextCheckAt" LIMIT 50
FOR UPDATE SKIP LOCKED
```

and moves `nextCheckAt` forward **before** the check runs. A second process skips rows the first has locked, and a monitor that is mid-check is no longer due. This gives safe overlap, and a path to more workers, with no Redis. Checks run through a concurrency limiter, first checks are jittered so monitors do not stampede, and after downtime the backlog drains in batches instead of one burst.

**What the load test found.** I inserted 200 monitors at 30-second intervals and ran the real scheduler against a test API. With the original limit of 50 checks per tick it **fell behind**: 200 monitors every 30 seconds need about 100 checks per tick. The fix was letting a tick claim several batches while monitors are still due. Results: [[fill from docs/performance.md]].

### 3. Turning a stream of checks into a trustworthy state

**Problem.** "Is it down?" is not a single failed request. Flapping APIs, slow-but-working APIs, paused monitors, edited monitors and "Check now" clicks all muddy the answer. An alerting system that cries wolf gets ignored.

**Solution.** The rules are one **pure function**, `evaluate(state, result) → { next state, events }`, with a table-driven test for every row of the rule table: three failures to go Down, three slow checks to go Degraded, three successes to leave Degraded, recovery closes the incident. Manual checks are stored but excluded from the machine, from incidents and from uptime. Events are emitted **after** the transaction commits.

Alerts use the same idea as an outbox: the alert row is written **in the same transaction** as the incident change, and a separate dispatcher sends it with retries and backoff. A broken mail server can therefore never break checking, and an incident can never exist without its alert being queued. A per-monitor cooldown logs suppressed sends so a flapping API cannot flood an inbox.

## What I only learned by deploying

Everything passed locally and in CI, yet four problems existed only in production:

- **Every visitor looked like the same person.** Behind Vercel and Render, Express saw a proxy's address for everyone, so the rate limits were one shared bucket. The fix is a trusted-proxy count, and I **measured** the right number on the live site from the forwarded-address header instead of guessing it. Too high is also a bug: visitors could forge their own address.
- **A shared cache could have served one user's data to another.** The CDN honours origin cache headers on proxied responses, so every API answer now says `no-store`.
- **A public sign-up form is an open relay** for a server that makes outbound requests. I added a per-visitor hourly sign-up limit and an account cap.
- **A free host that sleeps cannot run a scheduler.** The free web service stops after 15 idle minutes, which would silently stop all checking. I added an external pinger on the health endpoint (and made the health response show the process uptime so I can prove it never slept), chose a database that does not expire, switched email to a provider on an unblocked port, and added a nightly encrypted backup because the free database has none.

## Results

- [[N]] automated tests, [[N]] % server coverage, CI on every push including the production build
- 200 monitors at 30 s sustained in the load test; event-loop p99 [[ms]]
- [[18]] SSRF probes refused on the live site; full outage drill (down, incident, email, recovery) completed on production in [[N]] minutes
- [[99.x]] % measured uptime over [[7]] days by an external monitor
- Running cost: $0 a month on free tiers (Vercel, Render, Supabase, Brevo), with a documented path to paid hosting

## What I would do next

A public status page, webhook and Slack alerts, password reset by email, configurable thresholds, and checks from more than one region (the current design cannot tell "unreachable from here" from "down everywhere").
