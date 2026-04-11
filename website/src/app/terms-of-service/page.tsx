import Footer from "@/components/Footer";
import ScrollProgressBar from "@/components/ScrollProgressBar";
import ScrollToTop from "@/components/ScrollToTop";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — ezPrint",
};

export default function TermsOfService() {
  return (
    <>
      <ScrollProgressBar />
      <ScrollToTop />

      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="/" className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            ezPrint
          </a>
          <a href="/" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition">
            ← Back to Home
          </a>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-slate-700">
        <h1 className="text-4xl font-extrabold text-slate-900 mb-2">Terms of Service</h1>
        <p className="text-sm text-slate-400 mb-10">Last updated: April 2026</p>

        <div className="space-y-10 leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">1. Acceptance of Terms</h2>
            <p>
              By downloading, installing, or using ezPrint (the "Service"), you agree to be bound by these
              Terms of Service. If you do not agree, do not use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">2. Description of Service</h2>
            <p>
              ezPrint is a self-hosted print queue management platform for cyber cafe operators. It includes
              a desktop application, a mobile web interface for customers, and an admin dashboard. The platform
              is open source and provided by Poddar Solutions.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">3. Permitted Use</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>You may use ezPrint for lawful print management purposes at your cyber cafe or print shop.</li>
              <li>You may not use the platform to upload, distribute, or print illegal, harmful, or copyrighted content without authorization.</li>
              <li>You may not attempt to reverse engineer, exploit, or disrupt the platform or its infrastructure.</li>
              <li>You are responsible for all activity that occurs under your registered cafe account.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">4. File Uploads</h2>
            <p>
              Customers upload files at their own responsibility. You, as the cafe operator, are responsible
              for ensuring that files printed at your establishment do not infringe on third-party rights.
              ezPrint does not review or moderate uploaded content. All files are automatically deleted after
              the job expires.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">5. Account Suspension</h2>
            <p>
              Platform administrators reserve the right to suspend any cafe account that violates these terms,
              engages in abuse, or is flagged for suspicious activity. Suspended cafes will not be able to
              accept new print jobs until reactivated.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">6. Disclaimer of Warranties</h2>
            <p>
              The Service is provided "as is" without warranties of any kind. Poddar Solutions does not
              guarantee uninterrupted availability, data accuracy, or fitness for a particular purpose.
              Use the platform at your own risk.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">7. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by law, Poddar Solutions shall not be liable for any indirect,
              incidental, or consequential damages arising from your use of the Service, including loss of
              data, revenue, or business opportunities.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">8. Open Source</h2>
            <p>
              ezPrint is open source software. The source code is available on{" "}
              <a
                href="https://github.com/rajatpoddar/qprinty"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:underline"
              >
                GitHub
              </a>
              . Use of the source code is subject to the terms of the applicable open source license.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">9. Changes to Terms</h2>
            <p>
              We may update these Terms at any time. Continued use of the Service after changes constitutes
              acceptance of the new Terms. We will update the "Last updated" date at the top of this page.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">10. Contact</h2>
            <p>
              Questions about these Terms? Reach us at{" "}
              <a href="mailto:legal@poddarsolutions.com" className="text-indigo-600 hover:underline">
                legal@poddarsolutions.com
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
