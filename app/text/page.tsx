import type { Metadata } from "next";
import { Portfolio } from "@/components/portfolio/portfolio";

// The text version of the site. Same content as the interactive desk at "/", as one scrolling page.
export const metadata: Metadata = { title: "Rohith Ejjaparapu | Text version" };

export default function TextVersion() {
  return <Portfolio />;
}
