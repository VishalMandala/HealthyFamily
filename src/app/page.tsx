'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Heart, Shield, Users, Pill, CalendarDays, FolderHeart,
  Bot, Baby, FileText, ShieldAlert, ArrowRight, Star,
  CheckCircle2, ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const features = [
  {
    icon: Users,
    title: 'Family Health Dashboard',
    description: "See everyone's health at a glance. Medications, appointments, and alerts — all in one place.",
    color: '#2563EB',
  },
  {
    icon: Pill,
    title: 'Smart Medicine Management',
    description: 'Never miss a dose. Reminders, tracking, and family alerts when medicines are missed.',
    color: '#8B5CF6',
  },
  {
    icon: FolderHeart,
    title: 'Health Vault',
    description: 'Like Google Photos for healthcare. Store prescriptions, reports, and scans — search instantly.',
    color: '#14B8A6',
  },
  {
    icon: Bot,
    title: 'AI Health Companion',
    description: 'Understand medical reports and prescriptions with AI explanations. No jargon.',
    color: '#F59E0B',
  },
  {
    icon: CalendarDays,
    title: 'Appointment Calendar',
    description: 'Track doctor visits, lab tests, and vaccinations. Automatic reminders for the whole family.',
    color: '#22C55E',
  },
  {
    icon: Baby,
    title: 'Pregnancy Companion',
    description: 'Week-by-week tracking, test schedules, and supplements. Family can follow along.',
    color: '#EC4899',
  },
  {
    icon: FileText,
    title: 'Prescription Intelligence',
    description: 'Upload prescriptions. AI extracts medicines and explains purpose and side effects.',
    color: '#2563EB',
  },
  {
    icon: ShieldAlert,
    title: 'Emergency Health Card',
    description: "One-tap access to blood group, allergies, medicines, and emergency contacts.",
    color: '#EF4444',
  },
];

const problemSolutions = [
  {
    problem: 'Father visits doctor. Son lives in Bangalore. Nobody knows what happened.',
    solution: 'Family Health Timeline',
    emoji: '👨‍👩‍👧‍👦',
  },
  {
    problem: 'Doctor says HbA1c is 8.2. Patient has no idea what it means.',
    solution: 'AI Report Explanation',
    emoji: '🔬',
  },
  {
    problem: '80-year-old father has 8 medicines with different timings. Forgets regularly.',
    solution: 'Smart Medicine Reminders',
    emoji: '💊',
  },
  {
    problem: 'Reports scattered across WhatsApp, email, physical files, hospital apps.',
    solution: 'Health Vault',
    emoji: '📁',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary text-primary-foreground">
                <Heart className="w-5 h-5" />
              </div>
              <span className="text-base font-bold text-foreground">HealthyFamily</span>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/login">
                <Button variant="default" size="sm" className="gap-1.5">
                  Open App <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="secondary" className="mb-6 px-4 py-1.5 text-sm font-medium">
              ✨ Family Healthcare, Reimagined
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-tight tracking-tight">
              One family.{' '}
              <span className="text-gradient-primary">One health.</span>{' '}
              One place.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              The healthcare operating system for Indian families. Manage medicines, appointments,
              reports, and health records for your parents, spouse, children — everyone.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
              <Link href="/login">
                <Button size="lg" className="gap-2 px-8 h-12 text-base rounded-xl shadow-lg hover:shadow-xl transition-shadow">
                  Get Started — It&apos;s Free
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Button variant="outline" size="lg" className="gap-2 px-8 h-12 text-base rounded-xl">
                See How It Works
              </Button>
            </div>
            <div className="flex items-center justify-center gap-6 mt-8 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-primary" />
                Healthcare-grade security
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
                100% Private
              </span>
            </div>
          </div>

          {/* Hero Image */}
          <div className="mt-16 max-w-5xl mx-auto">
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-border bg-card">
              <div className="aspect-[16/9] w-full relative">
                <Image
                  src="/images/landing-hero.png"
                  alt="HealthyFamily Dashboard"
                  fill
                  className="object-cover"
                  priority
                />
              </div>
              <div className="absolute inset-0 ring-1 ring-inset ring-black/10 rounded-2xl" />
            </div>
          </div>
        </div>

        {/* Gradient orbs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[#14B8A6]/5 rounded-full blur-3xl pointer-events-none" />
      </section>

      {/* Problem → Solution */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground">
              Real problems. Real solutions.
            </h2>
            <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
              Every feature exists because it solves a painful, recurring problem that families face every day.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {problemSolutions.map((item, i) => (
              <Card key={i} className="card-healthcare overflow-hidden">
                <CardContent className="p-6">
                  <div className="text-3xl mb-4">{item.emoji}</div>
                  <p className="text-sm text-muted-foreground italic mb-4">
                    &ldquo;{item.problem}&rdquo;
                  </p>
                  <div className="flex items-center gap-2">
                    <ArrowRight className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-primary">{item.solution}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground">
              Everything your family needs
            </h2>
            <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
              10 modules designed for real healthcare coordination. Built with care.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <Card key={i} className="card-healthcare group">
                  <CardContent className="p-6">
                    <div
                      className="p-2.5 rounded-xl w-fit mb-4 transition-transform group-hover:scale-110"
                      style={{ backgroundColor: `${feature.color}12` }}
                    >
                      <Icon className="w-5 h-5" style={{ color: feature.color }} />
                    </div>
                    <h3 className="text-sm font-semibold text-foreground mb-2">{feature.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{feature.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Family Graph Visualization */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="secondary" className="mb-4 px-3 py-1">
              🔮 The Vision
            </Badge>
            <h2 className="text-3xl font-bold text-foreground">
              The Family Health Graph
            </h2>
            <p className="mt-4 text-muted-foreground">
              One dashboard. One timeline. One place for your entire family&apos;s health.
            </p>

            {/* Family tree visualization */}
            <div className="mt-10 p-6 lg:p-8 rounded-2xl bg-card border border-border">
              <div className="font-mono text-left text-sm space-y-1 text-muted-foreground">
                <p className="text-foreground font-semibold">🏠 Sharma Family</p>
                <p>&nbsp;&nbsp;│</p>
                <p>&nbsp;&nbsp;├── 👨 <span className="text-foreground">Father</span></p>
                <p>&nbsp;&nbsp;│&nbsp;&nbsp;&nbsp;├── <span className="text-[#EF4444]">Diabetes</span> · <span className="text-[#F59E0B]">BP</span></p>
                <p>&nbsp;&nbsp;│&nbsp;&nbsp;&nbsp;├── 💊 5 Active Medicines</p>
                <p>&nbsp;&nbsp;│&nbsp;&nbsp;&nbsp;└── 📊 Adherence: <span className="text-[#22C55E]">92%</span></p>
                <p>&nbsp;&nbsp;│</p>
                <p>&nbsp;&nbsp;├── 👩 <span className="text-foreground">Mother</span></p>
                <p>&nbsp;&nbsp;│&nbsp;&nbsp;&nbsp;├── <span className="text-[#8B5CF6]">Thyroid</span></p>
                <p>&nbsp;&nbsp;│&nbsp;&nbsp;&nbsp;└── 📋 Last test: 15 days ago</p>
                <p>&nbsp;&nbsp;│</p>
                <p>&nbsp;&nbsp;├── 🤰 <span className="text-foreground">Wife</span></p>
                <p>&nbsp;&nbsp;│&nbsp;&nbsp;&nbsp;└── <span className="text-[#EC4899]">Week 20</span> — Anomaly scan due</p>
                <p>&nbsp;&nbsp;│</p>
                <p>&nbsp;&nbsp;└── 👶 <span className="text-foreground">Child</span></p>
                <p>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└── 💉 Next vaccination in 14 days</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-3xl mx-auto text-center px-4">
          <h2 className="text-3xl font-bold text-foreground">
            Start managing your family&apos;s health today
          </h2>
          <p className="mt-4 text-muted-foreground">
            Free to use. No credit card required. Your health data stays private.
          </p>
          <Link href="/login">
            <Button size="lg" className="mt-8 gap-2 px-10 h-14 text-base rounded-xl shadow-lg">
              Open HealthyFamily <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">HealthyFamily</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Made with ❤️ for families. Not a medical device. Always consult your doctor.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
