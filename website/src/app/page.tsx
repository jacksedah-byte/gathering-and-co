import type { Metadata } from "next";
import HomeExperience from "./home-experience";

export const metadata: Metadata = {
  title: "The Gathering & Co. | Good things happen when people come together",
  description: "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room.",
};

export default function HomePage() {
  return <HomeExperience />;
}
