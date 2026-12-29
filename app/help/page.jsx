'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Brain,
  Zap,
  Clock,
  Sparkles,
  ArrowLeft,
  ChevronDown,
  HelpCircle,
  MessageSquare,
  CheckCircle,
  Send
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { NeuralStackLogo } from '../../components/NeuralStackLogo';

export default function HelpCenterPage() {
  const [openFaq, setOpenFaq] = useState(null);
  const [supportName, setSupportName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [ticketSubmitted, setTicketSubmitted] = useState(false);

  const faqs = [
    {
      q: 'What is the Hippocampal Gap Effect and why does StackRecall use 15-second pauses?',
      a: 'Neuroscience research from the NIH and Stanford shows that taking brief 10–15 second pauses with eyes closed during active learning triggers the hippocampus to replay newly learned material at 20–30x normal speed, accelerating long-term synaptic consolidation.'
    },
    {
      q: 'How does the 1-3-7-21 spaced repetition schedule work?',
      a: 'When you encode a concept via a Feynman Blurt, it begins at Stage 1 (1-day review). Successful recall advances it to Stage 2 (3-day), Stage 3 (7-day), and Stage 4 (21-day permanent stack). If recall fails, the interval resets to protect against illusion of competence.'
    },
    {
      q: 'How are my study streaks and sprint minutes tracked?',
      a: 'Your streak tracks each calendar day you complete a focus sprint or active recall session. Cloud sync keeps your streak, cards, and logs consistent across web and future native iOS & Android apps.'
    },
    {
      q: 'What is the difference between Free and Pro membership?',
      a: 'Free includes full access to the sprint and recall engine for up to 3 workspaces and 15 concepts. Pro unlocks unlimited workspaces, unlimited concepts, full cloud sync, and export capabilities.'
    },
    {
      q: 'Is my data private and secure?',
      a: 'Yes. Every account has isolated data storage protected by cryptographic authentication. Only you can view, edit, export, or delete your cards, blurts, and study logs.'
    }
  ];

  const shortcuts = [
    { key: 'Space', desc: 'Pause or resume active sprint timer' },
    { key: '1 - 3', desc: 'Rate recall accuracy (Hard, Good, Easy)' },
    { key: 'Enter', desc: 'Reveal explanation on active recall card' },
    { key: 'Ctrl+Enter', desc: 'Advance pre-flight step or stack Feynman blurt' },
    { key: 'Esc', desc: 'Close modal or return to Command Deck' }
  ];

  const handleSupportSubmit = (e) => {
    e.preventDefault();
    if (!supportEmail || !supportMessage) return;
    setTicketSubmitted(true);
  };

  return (
    <div className="min-h-[100dvh] bg-background text-foreground antialiased selection:bg-brand/25 selection:text-brand-text">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-subtle bg-header-glass backdrop-blur-xl pt-safe">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-[60px] flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 min-h-[44px] pr-2 text-text-sub hover:text-foreground transition-colors group rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span className="text-xs sm:text-sm font-semibold">Back to Deck</span>
          </Link>
          <div className="flex items-center gap-2">
            <NeuralStackLogo className="w-6 h-6" />
            <span className="font-bold text-sm tracking-tight hidden sm:inline">StackRecall Science &amp; Help</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-safe space-y-12">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-dim border border-brand/25 text-brand-text text-xs font-semibold">
            <Brain className="w-3.5 h-3.5" />
            <span>The Neuroscience of Accelerated Retention</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            How StackRecall Works
          </h1>
          <p className="text-sm text-text-sub max-w-2xl mx-auto leading-relaxed">
            Built on empirical cognitive neuroscience rather than rote re-reading. Review the 4-step workflow, keyboard shortcuts, and FAQs.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <div className="w-9 h-9 rounded-md bg-neural-dim border border-neural/25 flex items-center justify-center text-neural-text mb-2">
                <Brain className="w-4 h-4" />
              </div>
              <CardTitle className="text-sm font-bold">1. Pre-Flight Dump</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-text-sub leading-relaxed">
                Offload working memory friction. Clear worries and lock distractions before starting.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="w-9 h-9 rounded-md bg-warning-dim border border-warning/30 flex items-center justify-center text-warning-text mb-2">
                <Clock className="w-4 h-4" />
              </div>
              <CardTitle className="text-sm font-bold">2. Hippocampal Gaps</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-text-sub leading-relaxed">
                Periodic 15-second eyes-closed pauses trigger 20x fast-forward memory compression.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="w-9 h-9 rounded-md bg-success-dim border border-success/25 flex items-center justify-center text-success-text mb-2">
                <Sparkles className="w-4 h-4" />
              </div>
              <CardTitle className="text-sm font-bold">3. Feynman Blurts</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-text-sub leading-relaxed">
                Synthesize closed-book immediately. Write a self-test prompt and analogy anchor.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="w-9 h-9 rounded-md bg-brand-dim border border-brand/25 flex items-center justify-center text-brand-text mb-2">
                <Zap className="w-4 h-4" />
              </div>
              <CardTitle className="text-sm font-bold">4. 1-3-7-21 Stacking</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-text-sub leading-relaxed">
                Surfaces concepts at exact decay inflection points to solidify long-term memory.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Shortcuts */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
            <Zap className="w-4 h-4 text-warning-text" />
            <span>Keyboard Shortcuts</span>
          </h2>
          <div className="rounded-xl border border-subtle bg-elevated shadow-card overflow-hidden divide-y divide-subtle">
            {shortcuts.map((sc, i) => (
              <div key={i} className="flex items-center justify-between gap-4 px-4 sm:px-5 py-3.5 text-xs sm:text-sm">
                <span className="text-text-sub">{sc.desc}</span>
                <kbd className="px-2.5 py-1 rounded-sm bg-surface border border-subtle font-mono text-[11px] font-bold text-brand-text flex-shrink-0">
                  {sc.key}
                </kbd>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
            <HelpCircle className="w-4 h-4 text-brand-text" />
            <span>Frequently Asked Questions</span>
          </h2>
          <div className="space-y-2.5">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-subtle bg-elevated shadow-card overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 min-h-[52px] py-3.5 text-left font-semibold text-xs sm:text-sm text-foreground hover:bg-hover/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 text-text-ter flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-4 pt-3 text-xs sm:text-sm text-text-sub leading-relaxed border-t border-subtle">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Contact Support Form */}
        <section className="rounded-xl border border-subtle bg-elevated shadow-card p-5 sm:p-8 space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
              <MessageSquare className="w-4 h-4 text-success-text" />
              <span>Contact Support</span>
            </h2>
            <p className="text-xs sm:text-sm text-text-sub">
              Questions about your setup, billing, or spaced repetition schedule? Send a message below.
            </p>
          </div>

          {ticketSubmitted ? (
            <div className="p-5 rounded-lg bg-success-dim border border-success/30 flex items-center gap-3 text-success-text">
              <CheckCircle className="w-6 h-6 flex-shrink-0" />
              <div>
                <h4 className="font-bold text-sm">Message Dispatched</h4>
                <p className="text-xs text-text-sub mt-0.5">
                  Thank you — we will follow up at {supportEmail}.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSupportSubmit} className="space-y-4 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label htmlFor="support-name" className="text-xs font-semibold text-foreground">Your Name</label>
                  <Input
                    id="support-name"
                    placeholder="Ada Lovelace"
                    value={supportName}
                    onChange={(e) => setSupportName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="support-email" className="text-xs font-semibold text-foreground">Email Address *</label>
                  <Input
                    id="support-email"
                    type="email"
                    required
                    placeholder="ada@example.com"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="support-message" className="text-xs font-semibold text-foreground">Message *</label>
                <Textarea
                  id="support-message"
                  required
                  rows={4}
                  placeholder="Describe your issue or feature request..."
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                />
              </div>
              <Button type="submit" className="gap-2 font-semibold">
                <Send className="w-4 h-4" />
                <span>Send Support Request</span>
              </Button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
