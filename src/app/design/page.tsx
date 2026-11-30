import { notFound } from "next/navigation";
import { Playground } from "./Playground";

export const metadata = { title: "Design system", robots: { index: false } };

export default function DesignPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Playground />;
}
