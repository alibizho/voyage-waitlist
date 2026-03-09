import { useState, Suspense, lazy, useEffect } from 'react'

const Scene3D = lazy(() => import('./components/Scene3D'))

// Static hero: no JS bundle, paints immediately. Same size as 3D container to avoid CLS.
function HeroPlaceholder() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-transparent" aria-hidden="true">
      <svg
        className="w-40 h-40 sm:w-48 sm:h-48 text-foreground/15"
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="50" cy="50" r="45" stroke="currentColor" strokeWidth="1.5" />
        <ellipse cx="50" cy="50" rx="45" ry="22" stroke="currentColor" strokeWidth="1" />
        <ellipse cx="50" cy="50" rx="22" ry="45" stroke="currentColor" strokeWidth="1" />
        <path d="M5 50h90M50 5v90" stroke="currentColor" strokeWidth="0.75" />
      </svg>
    </div>
  )
}

const GOOGLE_SCRIPT_URL = import.meta.env.VITE_GOOGLE_SCRIPT_URL || ''

const RATE_LIMIT = 3
const RATE_LIMIT_WINDOW = 60 * 60 * 1000

function checkRateLimit(): boolean {
  const now = Date.now()
  const submissions = JSON.parse(
    localStorage.getItem('voyage_waitlist_submissions') || '[]'
  ) as number[]

  const recentSubmissions = submissions.filter(
    (time) => now - time < RATE_LIMIT_WINDOW
  )

  if (recentSubmissions.length >= RATE_LIMIT) {
    return false
  }

  recentSubmissions.push(now)
  localStorage.setItem(
    'voyage_waitlist_submissions',
    JSON.stringify(recentSubmissions)
  )
  return true
}

function App() {
  const [email, setEmail] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  // Defer 3D until after first paint + idle so FCP/LCP aren't blocked by Three.js
  const [show3D, setShow3D] = useState(false)
  useEffect(() => {
    const id = window.requestIdleCallback
      ? window.requestIdleCallback(() => setShow3D(true), { timeout: 2500 })
      : window.setTimeout(() => setShow3D(true), 2500)
    return () => {
      if (typeof id === 'number') window.cancelIdleCallback(id)
      else clearTimeout(id)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!email) return

    if (honeypot) {
      setIsSubmitted(true)
      return
    }

    if (!checkRateLimit()) {
      setError('Too many attempts. Please try again later.')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address.')
      return
    }

    setIsLoading(true)

    try {
      if (!GOOGLE_SCRIPT_URL) {
        console.log('Demo mode: Email would be saved:', email)
        await new Promise((resolve) => setTimeout(resolve, 800))
        setIsSubmitted(true)
        return
      }

      await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          timestamp: new Date().toISOString(),
          source: window.location.hostname,
          product: 'voyage',
        }),
      })

      setIsSubmitted(true)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header
        className="fixed top-0 left-0 right-0 z-50 px-6 py-5"
        role="banner"
      >
        <nav
          className="max-w-6xl mx-auto flex items-center justify-between"
          aria-label="Main navigation"
        >
          <a
            href="/"
            className="font-serif text-2xl tracking-tight text-foreground"
            aria-label="Voyage - Home"
          >
            Voyage
          </a>
        </nav>
      </header>

      <main
        className="flex-1 flex flex-col items-center justify-center px-6 pt-20 pb-12"
        role="main"
      >
        <article
          itemScope
          itemType="https://schema.org/SoftwareApplication"
          className="w-full flex flex-col items-center"
        >
          <meta itemProp="name" content="Voyage" />
          <meta
            itemProp="applicationCategory"
            content="AI Travel Agency"
          />
          <meta itemProp="operatingSystem" content="Web" />

          <div
            className="w-full max-w-lg h-[260px] sm:h-[320px] mb-2 mx-auto"
            aria-hidden="true"
          >
            {show3D ? (
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center">
                    <HeroPlaceholder />
                  </div>
                }
              >
                <Scene3D />
              </Suspense>
            ) : (
              <HeroPlaceholder />
            )}
          </div>

          <div className="text-center max-w-2xl mx-auto">
            <h1
              className="font-serif text-5xl sm:text-6xl lg:text-7xl text-foreground mb-5 tracking-tight leading-[1.05]"
              itemProp="headline"
            >
              Travel planned,<br />
              <span className="italic text-gold">beautifully</span>
            </h1>

            <p
              className="font-sans text-muted text-xl sm:text-2xl mb-8 max-w-lg mx-auto leading-relaxed"
              itemProp="description"
            >
              AI-powered travel. Tell us where you want to go — we find the best
              flights and handle the details. Coming soon.
            </p>

            <div
              className="w-12 h-px bg-border mx-auto mb-8"
              aria-hidden="true"
            />

            <section aria-label="Join waitlist">
              {isSubmitted ? (
                <div
                  className="font-sans text-foreground text-base"
                  role="status"
                  aria-live="polite"
                >
                  Thank you. We'll be in touch.
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-3 w-full max-w-md sm:max-w-sm mx-auto px-4 sm:px-0"
                  aria-label="Waitlist signup form"
                >
                  <input
                    type="text"
                    name="website"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                    autoComplete="off"
                    tabIndex={-1}
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: '-9999px',
                      opacity: 0,
                    }}
                  />

                  <div className="flex flex-col sm:flex-row gap-3">
                    <label htmlFor="email" className="sr-only">
                      Email address
                    </label>
                    <input
                      id="email"
                      type="email"
                      name="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                      aria-required="true"
                      aria-invalid={error ? 'true' : 'false'}
                      className="w-full sm:flex-1 h-12 px-6 sm:px-5 rounded-full border border-border bg-input-bg text-foreground text-base focus:outline-none focus:border-accent transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={isLoading}
                      aria-disabled={isLoading}
                      className="w-full sm:w-auto h-12 px-7 rounded-full bg-accent text-white font-sans text-base font-medium hover:opacity-90 transition-opacity disabled:opacity-60 whitespace-nowrap"
                    >
                      {isLoading ? 'Joining...' : 'Join waitlist'}
                    </button>
                  </div>

                  {error && (
                    <p className="text-red-500 text-sm font-sans" role="alert">
                      {error}
                    </p>
                  )}
                </form>
              )}
            </section>
          </div>

          <section
            className="sr-only features"
            aria-label="Product features"
          >
            <h2>Voyage AI Travel Agency Features</h2>

            <article>
              <h3>How Voyage Works</h3>
              <p>
                Voyage is an AI-powered travel agency. Describe your destination,
                dates, and budget in natural language. Our AI searches across
                airlines in real-time and surfaces the best options.
              </p>
              <ul>
                <li>Conversational trip planning — no dropdowns or forms</li>
                <li>Real-time flight search across 50+ airlines</li>
                <li>Smart curation by price, layovers, and preferences</li>
                <li>Privacy-first — we never sell or share your data</li>
              </ul>
            </article>

            <article>
              <h3>Why Choose Voyage?</h3>
              <p>
                Voyage combines a beautiful interface with powerful AI to plan
                travel the way you actually talk. Tell us what you want; we
                handle the rest.
              </p>
            </article>
          </section>
        </article>
      </main>

      <footer className="px-6 py-6" role="contentinfo">
        <div className="max-w-6xl mx-auto flex items-center justify-center">
          <p className="font-sans text-sm text-muted">
            © {new Date().getFullYear()} Voyage. AI Travel Agency.
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
