import PageFrame from "../page-frame";
import ContactForm from "../contact-form";

export const metadata = { title: "Partnerships | The Gathering & Co.", description: "Explore strategic, sponsorship, institutional, media, community, venue and production partnerships." };

export default function PartnershipsPage() {
  return <PageFrame pageKey="partnerships" section="Partnerships" variant="forest" title={<>Better together,<br />by <em>design.</em></>} description="We welcome conversations with people and organisations who see value in bringing the right communities together.">
    <div className="contact-page-grid"><div><p className="route-large-copy">Partnerships can strengthen an experience, extend its reach and make more possible for the people in the room.</p><div className="partnership-types">{["Strategic partnership", "Sponsorship", "Institutional collaboration", "Media partnership", "Community partnership", "Venue or production partnership"].map((item, index) => <div key={item}><span>0{index + 1}</span>{item}</div>)}</div></div><ContactForm kind="partnership" /></div>
  </PageFrame>;
}
