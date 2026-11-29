import {
  Activity,
  BellRing,
  ChartLine,
  Check,
  History,
  LockKeyhole,
  Play,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router";
import { Brand } from "../components/Brand";
import { SampleMonitorCard } from "../components/marketing/SampleMonitors";
import { ThemeToggle } from "../components/ThemeToggle";
import { ButtonLink } from "../components/ui/ButtonLink";
import { useAuth } from "../hooks/useAuth";
import { APP_NAME } from "../config";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const STEPS = [
  {
    title: "Add an endpoint",
    text: "Enter the URL, pick the method, add headers or a body, and say which status code means healthy.",
  },
  {
    title: "It is checked on a schedule",
    text: "Every result is stored: status code, response time and any error, so you can look back at what happened.",
  },
  {
    title: "You hear about it when it matters",
    text: "After three failed checks in a row an incident opens and you get an email. When the API recovers, you get that too.",
  },
];

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Activity,
    title: "Status at a glance",
    text: "A 24-hour strip per monitor shows every hour at once. One failed check is visible even before the monitor counts as down.",
  },
  {
    icon: ChartLine,
    title: "Response-time charts",
    text: "24 hours, 7 days or 30 days, with the average, the p95 and your slow threshold drawn in.",
  },
  {
    icon: History,
    title: "Incidents that run themselves",
    text: "An incident opens when a monitor goes down or degrades, closes when it recovers, and keeps its duration.",
  },
  {
    icon: BellRing,
    title: "Email alerts without the spam",
    text: "Alerts fire on state changes, not on every failed check. A cooldown stops a flapping API from filling your inbox.",
  },
  {
    icon: Play,
    title: "Check now",
    text: "Test an endpoint on demand while you debug. Manual checks never change a status or skew your uptime.",
  },
  {
    icon: LockKeyhole,
    title: "Secrets stay secret",
    text: "Headers and bodies are encrypted at rest and never shown back. Private and internal addresses are blocked.",
  },
];

const SCREENSHOTS = [
  {
    src: "/screenshots/dashboard.png",
    alt: "The dashboard: an all-systems banner and a 24-hour strip of checks for each monitor",
    caption: "The dashboard: is everything up? One glance.",
  },
  {
    src: "/screenshots/monitor-detail.png",
    alt: "A monitor's detail page with response-time and uptime charts and the list of recent checks",
    caption: "Response time, uptime and every check, for any monitor.",
  },
  {
    src: "/screenshots/incidents.png",
    alt: "The incidents page listing open and resolved incidents with their durations",
    caption: "Incidents open on their own and close when the API recovers.",
  },
  {
    src: "/screenshots/monitors.png",
    alt: "The monitor list with search, tag filter and sorting",
    caption: "Search, tag and sort once you have more than a few monitors.",
  },
];

const PLANS = [
  {
    name: "Free",
    price: "$0",
    text: "Everything you need to keep an eye on a few APIs.",
    points: [
      "5 monitors",
      "Checks every 5 minutes",
      "7 days of history",
      "Email alerts for down, slow and recovered",
    ],
  },
  {
    name: "Pro",
    price: "$9",
    text: "More endpoints and faster checks. Simulated pricing: no payment is taken.",
    points: [
      "50 monitors",
      "Checks every minute",
      "30 days of history",
      "Email alerts for down, slow and recovered",
    ],
  },
];

const FAQ = [
  {
    q: "When does an API count as down?",
    a: "After three failed checks in a row. One failed check is shown on the monitor so nothing is hidden, but it does not open an incident, so a single blip does not wake you up.",
  },
  {
    q: "What is a failed check?",
    a: "A timeout, a connection, DNS or TLS error, or a status code other than the one you expect. A response that is correct but slower than your limit is marked slow, not failed.",
  },
  {
    q: "Does the Check now button change my uptime?",
    a: "No. Manual checks are saved and shown, but they are left out of incidents and uptime, so pressing the button cannot create a fake outage.",
  },
  {
    q: "Are my API keys safe?",
    a: "Header and body values are encrypted before they are stored and are never shown again after you save them. Logs never contain them.",
  },
  {
    q: "Can it monitor localhost or a private network address?",
    a: "No, on purpose. The server refuses private, loopback and cloud-metadata addresses so nobody can use it to probe a network from the inside.",
  },
  {
    q: "Is this a real product?",
    a: "It is a portfolio project, built end to end by one developer. It is live, but sign-ups are capped and data may be reset, so please do not put production secrets into it.",
  },
];

const YEAR = new Date().getFullYear(); // read once, not on every render

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

/**
 * The public home page: shown at "/" to visitors who are not logged in, and always at "/welcome".
 * A logged-in visitor (who can only get here through /welcome) sees "Open dashboard" instead of the sign-up prompts.
 */
export function LandingPage() {
  useDocumentTitle("Know when your API breaks");
  const signedIn = useAuth().status === "authenticated";

  return (
    <div className="min-h-dvh bg-canvas text-fg">
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link to="/" className="mr-auto">
            <Brand />
          </Link>
          <nav aria-label="Page sections" className="hidden items-center gap-6 text-sm sm:flex">
            <a href="#how" className="text-fg-muted transition-colors hover:text-fg">
              How it works
            </a>
            <a href="#features" className="text-fg-muted transition-colors hover:text-fg">
              Features
            </a>
            <a href="#pricing" className="text-fg-muted transition-colors hover:text-fg">
              Pricing
            </a>
            <a href="#faq" className="text-fg-muted transition-colors hover:text-fg">
              FAQ
            </a>
          </nav>
          <ThemeToggle />
          {signedIn ? (
            <ButtonLink to="/" size="sm">
              Open dashboard
            </ButtonLink>
          ) : (
            <>
              {/* Wrapped, because a `hidden` class on the link itself would lose to the button's own display class */}
              <span className="hidden sm:inline-flex">
                <ButtonLink to="/login" variant="ghost" size="sm">
                  Sign in
                </ButtonLink>
              </span>
              <ButtonLink to="/register" size="sm">
                Get started
              </ButtonLink>
            </>
          )}
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--line)_1px,transparent_1px),linear-gradient(to_bottom,var(--line)_1px,transparent_1px)] bg-size-[56px_56px] opacity-50 mask-[radial-gradient(ellipse_at_top,black,transparent_70%)]"
          />
          <div className="relative mx-auto max-w-6xl px-4 pt-16 text-center sm:px-6 sm:pt-24">
            <h1
              className="animate-rise mx-auto max-w-3xl text-4xl font-semibold text-balance sm:text-hero"
              style={delay(0)}
            >
              Know when your API breaks. Before your users do.
            </h1>
            <p
              className="animate-rise mx-auto mt-5 max-w-2xl text-lg text-fg-muted text-balance"
              style={delay(80)}
            >
              {APP_NAME} checks your endpoints on a schedule, shows uptime and response time at a
              glance, opens an incident when something fails, and emails you when it does.
            </p>
            <div
              className="animate-rise mt-8 flex flex-wrap items-center justify-center gap-3"
              style={delay(160)}
            >
              {signedIn ? (
                <ButtonLink to="/" size="lg">
                  Open dashboard
                </ButtonLink>
              ) : (
                <ButtonLink to="/register" size="lg">
                  Start monitoring
                </ButtonLink>
              )}
              <a
                href="#how"
                className="inline-flex h-12 items-center rounded-control px-5 text-base font-medium text-fg-muted transition-colors hover:bg-subtle hover:text-fg"
              >
                See how it works
              </a>
            </div>
            <p className="animate-rise mt-4 text-sm text-fg-muted" style={delay(220)}>
              The free plan covers 5 monitors, checked every 5 minutes.
            </p>

            <div className="animate-rise mx-auto mt-14 max-w-4xl text-left" style={delay(300)}>
              <SampleMonitorCard className="shadow-xl" />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
          <h2 className="text-3xl font-semibold">How it works</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="rounded-xl border border-line bg-surface p-6">
                <span className="data grid size-8 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-soft-ink">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm text-fg-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section id="features" className="border-y border-line bg-surface">
          <div className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
            <h2 className="text-3xl font-semibold">
              Built for one developer, ready for production
            </h2>
            <p className="mt-3 max-w-2xl text-fg-muted">
              The things you need to know your API is healthy, and nothing you have to configure for
              an hour first.
            </p>
            <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <span className="grid size-10 place-items-center rounded-control bg-brand-soft text-brand-soft-ink">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm text-fg-muted">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Screenshots */}
        <section id="screens" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
          <h2 className="text-3xl font-semibold">See it working</h2>
          <p className="mt-3 max-w-2xl text-fg-muted">
            Real screens from the running app, filled with demo data.
          </p>
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {SCREENSHOTS.map((shot) => (
              <figure
                key={shot.src}
                className="overflow-hidden rounded-xl border border-line bg-surface"
              >
                <img
                  src={shot.src}
                  alt={shot.alt}
                  width={1440}
                  height={900}
                  loading="lazy"
                  className="w-full"
                />
                <figcaption className="border-t border-line px-4 py-3 text-sm text-fg-muted">
                  {shot.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Pricing (simulated: there is no billing) */}
        <section
          id="pricing"
          className="mx-auto max-w-6xl scroll-mt-20 border-t border-line px-4 py-24 sm:px-6"
        >
          <h2 className="text-3xl font-semibold">Pricing</h2>
          <p className="mt-3 max-w-2xl text-fg-muted">
            Billing is not built. Plans work as described below, and the paid one is a preview.
          </p>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {PLANS.map((plan) => (
              <div key={plan.name} className="rounded-xl border border-line bg-surface p-6">
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                <p className="data mt-2 text-3xl font-semibold">
                  {plan.price}
                  <span className="text-sm font-normal text-fg-muted"> / month</span>
                </p>
                <p className="mt-2 text-sm text-fg-muted">{plan.text}</p>
                <ul className="mt-5 space-y-2 text-sm">
                  {plan.points.map((point) => (
                    <li key={point} className="flex gap-2">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-brand-soft-ink"
                        aria-hidden="true"
                      />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-y border-line bg-surface">
          <div className="mx-auto max-w-3xl scroll-mt-20 px-4 py-24 sm:px-6">
            <h2 className="text-3xl font-semibold">Questions</h2>
            <div className="mt-8 divide-y divide-line rounded-xl border border-line">
              {FAQ.map((item) => (
                <details key={item.q} className="p-5">
                  <summary className="cursor-pointer font-medium">{item.q}</summary>
                  <p className="mt-2 text-sm text-fg-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final call to action: only for people who have no account yet */}
        {!signedIn && (
          <section className="mx-auto max-w-6xl px-4 py-24 text-center sm:px-6">
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold text-balance">
              Start monitoring your first API in a minute.
            </h2>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink to="/register" size="lg">
                Create a free account
              </ButtonLink>
              <ButtonLink to="/login" variant="secondary" size="lg">
                Sign in
              </ButtonLink>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-fg-muted sm:px-6">
          <span>
            © {YEAR} {APP_NAME}
          </span>
          {!signedIn && (
            <span className="flex gap-5">
              <Link to="/login" className="hover:text-fg">
                Sign in
              </Link>
              <Link to="/register" className="hover:text-fg">
                Create an account
              </Link>
            </span>
          )}
        </div>
      </footer>
    </div>
  );
}
