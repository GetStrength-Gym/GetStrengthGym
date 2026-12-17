import { getLegalHtml, type LegalDoc } from "@/lib/content";

// Privacy and Terms: a title over the gym's wording from content/<doc>.html (GS-44).
export default function LegalPage({ doc, title }: { doc: LegalDoc; title: string }) {
  return (
    <main>
      <div className="page-width section-space section-stack">
        <h1 className="section-heading page-title">{title}</h1>
        {/* Our own committed file, never visitor input. */}
        <div className="legal" dangerouslySetInnerHTML={{ __html: getLegalHtml(doc) }} />
      </div>
    </main>
  );
}
