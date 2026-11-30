import { LinkButton } from "@/components/ui";

export default function NotFound() {
  return (
    <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", textAlign: "center", padding: 24 }}>
      <div style={{ display: "grid", gap: 16, justifyItems: "center" }}>
        <h1 style={{ fontSize: "2.5rem" }}>Nothing here</h1>
        <p style={{ color: "var(--text-muted)" }}>This page doesn’t exist.</p>
        <LinkButton href="/" variant="secondary">Go home</LinkButton>
      </div>
    </main>
  );
}
