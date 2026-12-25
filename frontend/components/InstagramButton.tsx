import { getSite } from "@/lib/content";
import SocialIcon from "./SocialIcon";

// The gym takes enquiries through Instagram, not a form (GS-39).
export default function InstagramButton({ className }: { className: string }) {
  const link = getSite().outboundLinks.find(({ service }) => service === "Instagram");
  if (!link) return null;
  return <a href={link.url} className={"gs-button " + className}><SocialIcon service={link.service} />Message us on Instagram</a>;
}
