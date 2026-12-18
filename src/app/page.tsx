import Reveal from "@/components/Reveal";
import images from "@/data/images.json";
import site from "@/data/site.json";
import LeadershipCarousel from "@/components/LeadershipCarousel";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AccreditationCarousel from "@/components/AccreditationCarousel";
import NewsEvents from "@/components/NewsEvents";
import VideoGallery from "@/components/VideoGallery";
import {
  getAccreditationsWithFallback,
  getLeadershipWithFallback,
  getNewsWithFallback,
  getSiteOverviewWithFallback,
  getVideosWithFallback,
} from "@/lib/cms/fallback";

export const dynamic = "force-dynamic";

function Placeholder({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div className={`placeholder ${className}`} role="img" aria-label={`${label} placeholder image`}>
      <span>{label}</span>
    </div>
  );
}

export default async function Home() {
  const [accreditationsRes, overviewRes, videosRes, leadershipRes, newsRes] = await Promise.all([
    getAccreditationsWithFallback(),
    getSiteOverviewWithFallback(),
    getVideosWithFallback(),
    getLeadershipWithFallback(),
    getNewsWithFallback(),
  ]);

  const overview = overviewRes.data;

  return (
    <main>
      <Header />

      {/* hero section */}
      <section id="top" className="hero section-shell">
        <Reveal className="hero-copy">
          <p className="eyebrow">{overview.hero.eyebrow}</p>
          <h1>
            {overview.hero.title[0] ?? ""}
            <br />
            {overview.hero.title[1] ?? ""}
            <br />
            <em>{overview.hero.title[2] ?? ""}</em>
          </h1>
          <p className="hero-intro">{overview.hero.intro}</p>
        </Reveal>
        <Reveal className="hero-media">
          <img className="hero-image" src={overview.hero.asset} alt={overview.hero.alt} />
        </Reveal>
      </section>

      {/* mission and vision section */}
      <section id="teams" className="iqac-section">
        <div className="iqac-intro">
          <Reveal>
            <p className="eyebrow light">{site.iqac.eyebrow}</p>
            <h2>{site.iqac.title}</h2>
            <p>{site.iqac.subtitle}</p>
          </Reveal>
          <div className="metrics">
            {overview.metrics.map((metric) => (
              <div key={metric.label}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </div>
            ))}
          </div>
          <div className="principle-panels">
            {overview.panels.map((panel) => (
              <article key={panel.title}>
                <div className="panel-image-wrap">
                  <img className="panel-image" src={panel.asset} alt={panel.alt} />
                </div>
                <div className="panel-copy">
                  <h3>{panel.title}</h3>
                  <p>{panel.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
        <div className="director-card">
          {overview.director.asset ? (
            <img className="placeholder object-cover" src={overview.director.asset} alt={overview.director.name} />
          ) : (
            <Placeholder label={images.director.label} />
          )}
          <div className="director-copy">
            <p className="eyebrow light">{overview.director.role}</p>
            <h2>{overview.director.name}</h2>
            <p>{overview.director.text}</p>
          </div>
        </div>
      </section>

      {/* Approvals, Accreditation, Memberships & Rankings section */}
      <section id="outcomes" className="accreditation section-shell">
        <Reveal>
          <h2>
            {site.accreditation.title[0]}
            <br />
            {site.accreditation.title[1]}
            <br />
            <em>{site.accreditation.title[2]}</em>
          </h2>
        </Reveal>
        <AccreditationCarousel initialBadges={accreditationsRes.data} />
      </section>

      {/* University Quality Statement section */}
      <section id="quality-statement" className="statement section-shell">
        <Reveal className="statement-copy">
          <h2>
            {overview.statement.title[0] ?? ""}
            <br />
            {overview.statement.title[1] ?? ""}
          </h2>
          <p>{overview.statement.text}</p>
          <a className="blue-button" href="#publications">
            {overview.statement.action}
            <span>↗</span>
          </a>
        </Reveal>
        <Reveal>
          {overview.statement.asset ? (
            <img
              className="placeholder wide-placeholder object-cover"
              src={overview.statement.asset}
              alt={images.statement.alt}
            />
          ) : (
            <Placeholder label={images.statement.label} className="wide-placeholder" />
          )}
        </Reveal>
      </section>

      <VideoGallery data={videosRes.data} />

      {/* Leadership section */}
      <section id="leadership" className="leadership section-shell">
        <Reveal className="leadership-copy">
          <h2>{leadershipRes.data.title}</h2>
          <p>{leadershipRes.data.text}</p>
        </Reveal>
        <LeadershipCarousel messages={leadershipRes.data.messages} />
      </section>

      {/* Publications section */}
      <section id="publications" className="publication section-shell">
        <Reveal>
          <h2>
            {overview.publications.title[0] ?? ""}
            <br />
            <em>{overview.publications.title[1] ?? ""}</em>
          </h2>
          <p>{overview.publications.text}</p>
        </Reveal>
        <Reveal>
          {overview.publications.asset ? (
            <img
              className="placeholder publication-placeholder object-cover"
              src={overview.publications.asset}
              alt={images.publication.alt}
            />
          ) : (
            <Placeholder label={images.publication.label} className="publication-placeholder" />
          )}
        </Reveal>
      </section>

      <NewsEvents data={newsRes.data} />

      <Footer />
    </main>
  );
}
