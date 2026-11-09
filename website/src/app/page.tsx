import HomeExperience from "./home-experience";
import { pageMetadata } from "./cms-data";

export function generateMetadata() {
  return pageMetadata("home", { title: "The Gathering & Co. | Good things happen when people come together", description: "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room." });
}

export default function HomePage() {
  return <HomeExperience />;
}
