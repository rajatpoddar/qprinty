import Footer from "@/components/Footer";
import ScrollProgressBar from "@/components/ScrollProgressBar";
import ScrollToTop from "@/components/ScrollToTop";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — ezPrint",
};

export default function PrivacyPolicy() {
  return (
    <>
      <ScrollProgressBar />
      <ScrollToTop />

      {/* Header */}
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
        <h1 className="text-4xl font-extrabold text-slate-900 mb-2">Privacy Policy</h1>
        <p className="text-sm text-slate-400 mb-10">Last updated: April 2026</p>

        <div className="space-y-10 leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">1. Overview</h2>
            <p>
              ezPrint ("we", "our", or "us") is a print queue management platform developed by Poddar Solutions.
              This Privacy Policy explains how we collect, use, and protect information when you use our platform,
              including the desktop app, mobile web interface, and admin dashboard.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">2. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Uploaded Files:</strong> Documents and images uploaded by customers for printing. These are stored temporarily and automatically deleted after the job expires (within 10 minutes of upload).</li>
              <li><strong>Cafe Information:</strong> Name, owner name, phone number, email address, and address provided during cafe registration.</li>
              <li><strong>Usage Data:</strong> Print job counts, timestamps, and queue activity used for operational statistics.</li>
              <li><strong>Device Identifiers:</strong> A randomly generated UUID stored locally on the cafe operator's desktop to identify the device. No personal data is tied to this ID.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">3. How We Use Your Information</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>To process and manage print jobs in real time.</li>
              <li>To display queue statistics and trends in the admin dashboard.</li>
              <li>To identify and contact cafe owners for support purposes.</li>
              <li>To detect and prevent abuse (rate limiting, suspension).</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">4. File Storage & Deletion</h2>
            <p>
              All uploaded files are stored in PocketBase file storage on our self-hosted infrastructure.
              Files are automatically purged after the print job expires (10 minutes) or is completed.
              We do not retain, analyze, or share the contents of uploaded files.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">5. Data Sharing</h2>
            <p>
              We do not sell, rent, or share your personal data with third parties. Data is only accessible
              to authorized platform administrators via the admin dashboard, protected by a secret token.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">6. Data Security</h2>
            <p>
              All data is transmitted over HTTPS. PocketBase is self-hosted and protected behind Cloudflare.
              Admin access requires a secret bearer token. We follow industry-standard practices to protect
              your data, though no system is 100% immune to breaches.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">7. Your Rights</h2>
            <p>
              Cafe owners may request deletion of their account and associated data at any time by contacting
              us at the email below. Customer-uploaded files are automatically deleted and are not linked to
              any personal identity.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">8. Contact</h2>
            <p>
              For privacy-related questions, contact us at{" "}
              <a href="mailto:privacy@poddarsolutions.com" className="text-indigo-600 hover:underline">
                privacy@poddarsolutions.com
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
