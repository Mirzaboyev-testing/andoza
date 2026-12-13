import type { Metadata } from "next";
import { NewProjectView } from "./new-project-view";

export const metadata: Metadata = { title: "Yangi jarayon kartasi" };

export default function NewProjectPage() {
  return <NewProjectView />;
}
