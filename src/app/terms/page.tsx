import React from 'react';
import Link from 'next/link';
import { Heart, ArrowLeft, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function TermsAndConditions() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="ghost" size="icon" className="text-muted-foreground">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div className="flex items-center gap-2.5">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 text-primary">
                  <Heart className="w-4 h-4" />
                </div>
                <span className="text-base font-bold text-foreground">HealthyFamily</span>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-20">
        <div className="space-y-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight mb-4">
              Terms and Conditions
            </h1>
            <p className="text-muted-foreground">
              Last Updated: June 19, 2026
            </p>
          </div>

          <div className="p-6 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-semibold text-lg mb-1">1. NOT A MEDICAL DEVICE OR MEDICAL ADVICE</h2>
                <p className="text-sm leading-relaxed">
                  HealthyFamily is a health administration and information platform. We are NOT a healthcare provider, hospital, or medical device. The AI insights, predictions, summaries, and explanations provided by our platform are for educational and organizational purposes only. They do NOT substitute the professional clinical judgment, diagnosis, or treatment advice of a licensed physician. IN A MEDICAL EMERGENCY, ALWAYS CALL YOUR LOCAL EMERGENCY NUMBER (E.G., 911 OR 112) IMMEDIATELY. DO NOT RELY ON THIS APP FOR URGENT CARE.
                </p>
              </div>
            </div>
          </div>

          <div className="prose prose-slate dark:prose-invert max-w-none">
            <h3>2. Artificial Intelligence (AI) Disclaimer</h3>
            <p>
              Our platform utilizes advanced Artificial Intelligence (LLMs) to read medical reports, summarize prescriptions, and answer general health queries. By using this service, you explicitly acknowledge that:
            </p>
            <ul>
              <li>AI can occasionally "hallucinate" or generate completely incorrect, inaccurate, or misleading information.</li>
              <li>AI-generated report translations are simplified estimations and must be verified by a human doctor.</li>
              <li>You will never alter your medication dosage or ignore a doctor's advice based on an AI response within HealthyFamily.</li>
            </ul>

            <h3>3. Managing Family Health Data</h3>
            <p>
              HealthyFamily allows you to create profiles, upload medical reports, and track medications on behalf of your family members (e.g., parents, children, spouse). By uploading data belonging to a third party:
            </p>
            <ul>
              <li>You warrant that you have explicit, legally valid consent from the adult family member to process and store their highly sensitive personal health information (PHI) on our platform.</li>
              <li>If you are tracking data for a minor, you warrant that you are their legal parent or guardian.</li>
              <li>You agree to immediately delete the family member's data if they revoke their consent.</li>
            </ul>

            <h3>4. Data Privacy and Security</h3>
            <p>
              We treat your medical data with the highest security standards. While we implement industry-standard encryption (in-transit and at-rest), we are currently operating as a consumer health application. Therefore:
            </p>
            <ul>
              <li>You remain solely responsible for the security of your account credentials (passwords, OTPs).</li>
              <li>You agree not to share your account access with unauthorized individuals.</li>
              <li>For detailed information on how your data is collected, processed, and anonymized for AI inference, please review our Privacy Policy.</li>
            </ul>

            <h3>5. Third-Party Integrations</h3>
            <p>
              Our application may interface with external APIs (like LLM providers, OCR services, or SMS reminders). We do not guarantee 100% uptime of these third-party services. A failure of an automated SMS medication reminder does not absolve you of the responsibility to administer medication on time.
            </p>

            <h3>6. Indemnification</h3>
            <p>
              To the fullest extent permitted by applicable law, you agree to indemnify, defend, and hold harmless HealthyFamily, its founders, and affiliates from any claims, damages, liabilities, injuries, or losses arising from your reliance on the app's AI insights, missed medication reminders, or failure to seek professional medical intervention.
            </p>

            <h3>7. Account Termination</h3>
            <p>
              We reserve the right to suspend or terminate your account immediately if we detect abuse of the AI systems, unauthorized sharing of third-party health data without consent, or violations of these Terms. Upon account deletion, all associated health records will be permanently purged from our active databases.
            </p>

            <div className="mt-12 pt-8 border-t border-border">
              <p className="text-sm text-muted-foreground">
                If you have any questions regarding these Terms and Conditions, please contact our legal team at legal@healthyfamily.app.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
