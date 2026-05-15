import { Link } from "react-router-dom";
import Card from "../components/Card";
import { useAuth } from "../context/AuthContext";
import { ROLES } from "../utils/roles";

function StatBlock({ figure, title, children }) {
  return (
    <div className="text-center md:text-left px-4 py-2 border-b md:border-b-0 md:border-r border-sand-deep/60 last:border-0 md:last:border-r-0">
      <p className="font-display text-3xl sm:text-4xl text-heritage tabular-nums">
        {figure}
      </p>
      <h3 className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted">
        {title}
      </h3>
      <p className="mt-2 text-sm text-ink-muted leading-relaxed max-w-xs mx-auto md:mx-0">
        {children}
      </p>
    </div>
  );
}

function Home() {
  const { isAuthenticated, user } = useAuth();
  const isCustomer = user?.role === ROLES.CUSTOMER;
  const isDesigner = user?.role === ROLES.DESIGNER;
  const isVendor = user?.role === ROLES.VENDOR;

  const linkClass =
    "mt-4 inline-block text-sm font-semibold text-accent-dim underline underline-offset-4 decoration-accent/40 hover:text-heritage hover:decoration-accent transition-colors";

  return (
    <div className="w-full">
      <section
        className="relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen bg-heritage text-parchment overflow-hidden"
        aria-labelledby="hero-heading"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #c4a574 0%, transparent 45%), radial-gradient(circle at 80% 60%, #243d32 0%, transparent 40%)",
          }}
        />
        <div className="relative max-w-6xl mx-auto px-6 pt-14 pb-20 md:pt-20 md:pb-28 text-center">
          <img
            src="/zawaya-logo.png"
            alt=""
            width={176}
            height={176}
            className="mx-auto h-28 w-28 sm:h-36 sm:w-36 md:h-40 md:w-40 object-contain drop-shadow-[0_6px_24px_rgba(0,0,0,0.35)]"
            decoding="async"
          />
          <h1 id="hero-heading" className="sr-only">
            Zawaya
          </h1>
          <p className="mt-8 font-display text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight tracking-tight max-w-3xl mx-auto">
            Shape the rooms you live in — with craft, clarity, and care.
          </p>
          <p className="mt-6 text-base sm:text-lg text-stone-300/90 max-w-2xl mx-auto leading-relaxed font-light">
            AI-assisted interior design: match tiles to your vision, preview
            furniture in your space, and collaborate with designers — grounded
            in one calm workspace.
          </p>
          {!isAuthenticated ? (
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/login"
                className="inline-flex rounded-sm bg-accent px-8 py-3 text-sm font-semibold tracking-wide text-heritage hover:bg-accent-hover transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="inline-flex rounded-sm border border-parchment/35 bg-transparent px-8 py-3 text-sm font-semibold tracking-wide text-parchment hover:bg-white/10 transition-colors"
              >
                Sign up
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      {!isVendor ? (
        <section className="relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen bg-sand-deep/50 border-y border-sand-deep">
          <div className="max-w-6xl mx-auto px-6 py-12 md:py-16">
            <h2 className="font-display text-2xl md:text-3xl text-heritage text-center mb-10 md:mb-14">
              Built for thoughtful projects
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-y-10 md:gap-y-0">
              <StatBlock figure="01" title="Tile intelligence">
                Upload a photo and surface visually similar pieces from your
                catalog — ranked, comparable, ready to shortlist.
              </StatBlock>
              <StatBlock figure="02" title="Room staging">
                Set style and budget, then preview AI-assisted layouts with real
                furniture picks you can trace back to products.
              </StatBlock>
              <StatBlock figure="03" title="Designer bridge">
                Post a brief, review offers, and move forward with a single
                chosen proposal — without losing the thread.
              </StatBlock>
              <StatBlock figure="∞" title="One destination">
                Tiles, ideas, and people in one flow — less switching, more
                continuity from first inspiration to decision.
              </StatBlock>
            </div>
          </div>
        </section>
      ) : null}

      <section className="max-w-6xl mx-auto px-0 sm:px-0 pt-16 pb-6">
        {isVendor ? (
          <>
            <h2 className="font-display text-2xl md:text-3xl text-heritage text-center mb-4">
              Your supplier workspace
            </h2>
            <p className="text-center text-ink-muted text-sm max-w-xl mx-auto mb-10">
              Manage the tiles and furniture you list on Zawaya. Customer-facing
              AI tools stay limited to buyers and designers.
            </p>
            <div className="max-w-lg mx-auto space-y-6">
              <Card>
                <h3 className="text-lg font-semibold text-heritage tracking-tight">
                  Catalog &amp; company
                </h3>
                <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                  Add or edit your products, set prices and details, and keep
                  your company profile up to date.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <Link
                    to="/vendor"
                    className="inline-flex justify-center rounded-sm bg-accent px-5 py-2.5 text-sm font-semibold text-heritage hover:bg-accent-hover transition-colors"
                  >
                    Open supplier dashboard
                  </Link>
                  <Link
                    to="/profile"
                    className="inline-flex justify-center rounded-sm border border-sand-deep px-5 py-2.5 text-sm font-semibold text-heritage hover:bg-sand-deep/40 transition-colors"
                  >
                    Company profile
                  </Link>
                </div>
              </Card>
            </div>
          </>
        ) : (
          <>
            <h2 className="font-display text-2xl md:text-3xl text-heritage text-center mb-4">
              Explore the platform
            </h2>
            <p className="text-center text-ink-muted text-sm max-w-xl mx-auto mb-12">
              For homeowners, designers, and suppliers — use what you need
              today.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              <Card>
                <h3 className="text-lg font-semibold text-heritage tracking-tight">
                  AI tile matching
                </h3>
                <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                  Upload a tile photo and see visually similar products from the
                  catalog, ranked by match strength.
                </p>
                {isAuthenticated ? (
                  <Link to="/tile-matching" className={linkClass}>
                    Open tile matching →
                  </Link>
                ) : (
                  <p className="mt-4 text-sm text-ink-muted/80">
                    Log in to use this feature.
                  </p>
                )}
              </Card>

              <Card>
                <h3 className="text-lg font-semibold text-heritage tracking-tight">
                  Smart room ideas
                </h3>
                <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                  Upload a room image, set style and budget, and get an
                  AI-staged look plus furniture picks from the catalog.
                </p>
                {isAuthenticated ? (
                  <Link to="/furniture-suggestions" className={linkClass}>
                    Open room ideas →
                  </Link>
                ) : (
                  <p className="mt-4 text-sm text-ink-muted/80">
                    Log in to use this feature.
                  </p>
                )}
              </Card>

              <Card>
                <h3 className="text-lg font-semibold text-heritage tracking-tight">
                  Make my design
                </h3>
                <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                  Customers post a brief and sketch; designers submit offers.
                  Customers choose one offer to move the project forward.
                </p>
                {isAuthenticated && isCustomer ? (
                  <div className="mt-4 flex flex-col gap-2">
                    <Link
                      to="/make-my-design/customer"
                      className="text-sm font-semibold text-accent-dim underline underline-offset-4 decoration-accent/40 hover:text-heritage"
                    >
                      Customer dashboard →
                    </Link>
                    <Link
                      to="/make-my-design/request"
                      className="text-sm font-semibold text-accent-dim underline underline-offset-4 decoration-accent/40 hover:text-heritage"
                    >
                      New design request →
                    </Link>
                  </div>
                ) : isAuthenticated && isDesigner ? (
                  <Link to="/make-my-design/designer" className={linkClass}>
                    Designer dashboard →
                  </Link>
                ) : isAuthenticated ? (
                  <p className="mt-4 text-sm text-ink-muted/80">
                    This flow is for customers and designers. Suppliers can use
                    the supplier hub; check the header.
                  </p>
                ) : (
                  <p className="mt-4 text-sm text-ink-muted/80">
                    Sign up as a customer, designer, or supplier to use this
                    marketplace.
                  </p>
                )}
              </Card>

              <Card>
                <h3 className="text-lg font-semibold text-heritage tracking-tight">
                  Supplier hub
                </h3>
                <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                  Vendors and showrooms can manage how their business appears
                  and explore the same discovery tools customers use.
                </p>
                {isAuthenticated && isVendor ? (
                  <Link to="/vendor" className={linkClass}>
                    Open supplier workspace →
                  </Link>
                ) : isAuthenticated ? (
                  <p className="mt-4 text-sm text-ink-muted/80">
                    Signed in as{" "}
                    {isCustomer
                      ? "a customer"
                      : isDesigner
                        ? "a designer"
                        : "this account"}
                    . Register a supplier account to unlock this hub.
                  </p>
                ) : (
                  <Link to="/signup" className={linkClass}>
                    Sign up as a supplier →
                  </Link>
                )}
              </Card>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default Home;
