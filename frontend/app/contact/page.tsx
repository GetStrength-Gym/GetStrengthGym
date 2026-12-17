import type { Metadata } from "next";
import InstagramButton from "@/components/InstagramButton";
import JoinCta from "@/components/JoinCta";
import GymMap from "@/components/GymMap";
import PageHero from "@/components/PageHero";
import { getPhotos, getSite, isPreviewBuild } from "@/lib/content";
import { directionsUrl, telUrl } from "@/lib/format";

export const metadata: Metadata = {
  title: { absolute: "Contact GetStrength Gym — Penrose, Auckland" },
  description: "Questions about training, coaching or GetStrength Gym in Penrose, Auckland?",
  alternates: { canonical: "/contact/" },
};

export default function Contact() {
  const site = getSite();
  const preview = isPreviewBuild();
  const directions = directionsUrl(site.address);
  // Unconfirmed details are labelled in preview and left out of production.
  const details = [
    { term: "Phone", value: site.phone, href: site.phone && telUrl(site.phone) },
    { term: "Email", value: site.email, href: site.email && "mailto:" + site.email },
  ].filter(detail => detail.value || preview);
  const phoneHref = details.find(detail => detail.term === "Phone")?.href;

  return (
    <main className="contact">
      <PageHero photo={getPhotos().contactHero}>
        <p className="page-hero-kicker">Penrose, Auckland</p>
        <h1>Contact</h1>
        <p className="body-large">Questions about training, coaching or the gym?</p>
      </PageHero>

      <section aria-label="Contact details and map">
        <div className="page-width section-space contact-row">
          <section aria-labelledby="details-heading" className="details-card">
            <h2 id="details-heading">Get in touch</h2>
            {/* Above the details, so both buttons are on a phone's first screen. */}
            <div className="details-actions">
              <InstagramButton className="gs-button-primary" />
              {phoneHref && <a href={phoneHref} className="gs-button gs-button-secondary">Call the gym</a>}
            </div>
            <dl>
              {details.map(({ term, value, href }) => (
                <div key={term}><dt>{term}</dt><dd>{value && href ? <a href={href}>{value}</a> : "Awaiting confirmation"}</dd></div>
              ))}
              <div><dt>Address</dt><dd><address>{site.address.street}<br />{site.address.locality}</address></dd></div>
              {(site.memberAccessHours || site.staffedHours || preview) && (
                <div><dt>Hours</dt><dd>
                  {(site.memberAccessHours || preview) && <p>Member access: {site.memberAccessHours ?? "awaiting confirmation"}</p>}
                  {(site.staffedHours || preview) && <p>Viewings: {site.staffedHours ?? "awaiting confirmation"}</p>}
                </dd></div>
              )}
            </dl>
          </section>
          <div className="contact-map">
            <GymMap name={site.name} address={site.address} />
            <a href={directions} className="gs-button gs-button-secondary">Get directions<span className="sr-only"> (Google Maps)</span></a>
          </div>
        </div>
      </section>

      <JoinCta heading="Ready to join?" text="Sign up for a GS Gym membership online."
        note="Memberships are handled securely through Debit Success." />
    </main>
  );
}
