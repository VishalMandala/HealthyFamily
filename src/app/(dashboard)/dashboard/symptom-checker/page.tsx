import { SymptomChecker } from '@/components/chat/SymptomChecker';

export const metadata = {
  title: 'Symptom Checker | HealthyFamily',
  description: 'AI-powered symptom triage for your family.',
};

export default function SymptomCheckerPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Symptom Checker</h1>
        <p className="text-muted-foreground">
          Describe your symptoms to get a preliminary recommendation on what to do next.
        </p>
      </div>

      <SymptomChecker />
    </div>
  );
}
