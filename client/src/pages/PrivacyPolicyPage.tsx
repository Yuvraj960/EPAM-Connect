export function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
        <p className="mt-2 text-sm text-slate-500">
          Your personal contact details belong to you and are never shared without explicit consent.
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-base font-bold text-slate-900">1. Data We Collect</h2>
            <p className="mt-1">
              We collect only your name, email address, phone number, college name, optional
              LinkedIn URL, joining batch, and joining details when you voluntarily submit them.
              Passwords are stored using strong cryptographic hashing and are never readable.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-slate-900">2. Hidden by Default</h2>
            <p className="mt-1">
              Newly registered students are hidden from all directories. Only students who
              explicitly submit their joining information and consent to specific contact methods
              appear in directories, and only those approved contact methods are returned by our API.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-slate-900">3. Control, Withdrawal &amp; Deletion</h2>
            <p className="mt-1">
              You can update your contact visibility, temporarily hide your profile, withdraw your
              joining information, or permanently delete your account at any time from Profile
              Settings.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-slate-900">4. Search Engine Protection</h2>
            <p className="mt-1">
              Student directories require authentication and active joining participation, and include
              noindex headers so personal data is never exposed to public search engines.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
