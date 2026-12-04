export function GuidelinesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-bold text-slate-900">Community Guidelines</h1>
        <p className="mt-2 text-sm text-slate-500">
          EPAM Connect is an independent, student-driven community platform.
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-base font-bold text-slate-900">1. Respect Privacy &amp; Consent</h2>
            <p className="mt-1">
              Never scrape, screenshot, or redistribute another student&apos;s contact information
              outside this platform. Use shared LinkedIn, email, or phone numbers strictly for
              respectful onboarding, networking, travel, or accommodation coordination.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-slate-900">2. Authentic Information Only</h2>
            <p className="mt-1">
              Provide accurate college, joining date, and office location information. Impersonation
              or misleading profiles will result in account suspension.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-slate-900">3. Zero Spam or Harassment</h2>
            <p className="mt-1">
              Unsolicited promotions, broker spam, offensive remarks, or harassment in discussions
              or direct messages are prohibited. Use the Report button to flag violations.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-slate-900">4. Independent Platform</h2>
            <p className="mt-1">
              EPAM Connect is not an official EPAM Systems platform. Do not share confidential
              offer letters, internal documents, or proprietary information.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
