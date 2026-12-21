export default function SetupRequiredPage() {
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <p className="eyebrow">PRIVATE INSTANCE SETUP</p>
        <h1>PUNTER AI</h1>
        <h2>Owner access is not configured</h2>
        <p className="auth-copy">The deployment is intentionally locked until the owner email is configured. No dashboard or prediction data is exposed.</p>
      </section>
    </main>
  );
}
