import Link from "next/link";

export default function Home() {
  return (
    <main style={{ padding: "2rem" }}>
      <h1>Electrician Help</h1>
      <p style={{ marginTop: "1rem" }}>
        Have an electrical problem? Upload photos and tell us what&apos;s wrong.
        We&apos;ll review your issue and connect you with an electrician.
      </p>

      <p style={{ marginTop: "2rem" }}>
        <Link href="/request">Get Started</Link>
      </p>
    </main>
  );
}
