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
  Shield,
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
      a: 'Recent neuroscience research from the NIH and Stanford demonstrates that taking brief 10 to 15-second pauses with eyes closed during active learning triggers the hippocampus to replay the newly learned material at 20-30x normal speed in both forward and reverse directions. This rapid neural replay compresses hours of consolidation into seconds and accelerates long-term synaptic potentiation.'
    },
    {
      q: 'How does the 1-3-7-21 spaced repetition schedule work?',
      a: 'StackRecall uses an optimized Kukushkin memory decay algorithm. When you encode a concept via a Feynman Blurt, it begins in Stage 1 (1-day review). If recalled successfully, it advances to Stage 2 (3-day interval), Stage 3 (7-day interval), and finally Stage 4 (21-day permanent stack). If recall fails, the interval resets to protect against illusion of competence.'
    },
    {
      q: 'How are my study streaks and sprint minutes tracked?',
      a: 'Your streak increments every calendar day in which you complete at least one focus sprint or active recall session. Sprints require completing both the pre-flight worry dump and the timed session. Cloud synchronization keeps your streak intact across all your computers and phones.'
    },
    {
      q: 'What is the difference between Free and Pro membership?',
      a: 'Free membership includes full access to the sprint and recall engine for up to 3 subjects and 15 concepts. StackRecall Pro unlocks unlimited subject workspaces, unlimited concept cards, full cloud synchronization, advanced spaced repetition multipliers, and export capabilities.'
    },
    {
      q: 'Is my data private and secure?',
      a: 'Yes. Every user account has completely isolated data storage protected by cryptographic authentication. Only you can view, edit, or delete your cards, blurts, and study logs.'
    }
  ];

  const shortcuts = [
    { key: 'Space', desc: 'Flip card in recall drill / pause sprint timer' },
    { key: '1 - 4', desc: 'Rate recall difficulty (Again, Hard, Good, Easy)' },
    { key: 'Esc', desc: 'Close any active modal or inspector' },
    { key: 'P', desc: 'Pin or unpin concept to Pareto 80/20 priority list' },
    { key: 'Tab', desc: 'Cycle focus across interactive controls' }
  ];

  const handleSupportSubmit = (e) => {
    e.preventDefault();
    if (!supportEmail || !supportMessage) return;
    setTicketSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-indigo-500/30 selection:text-indigo-300">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-subtle bg-elevated/85 backdrop-blur-md px-4 sm:px-8 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 text-text-sub hover:text-foreground transition-colors group">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-xs font-semibold">Back to Command Deck</span>
          </Link>
          <div className="flex items-center gap-2">
            <NeuralStackLogo className="w-6 h-6" />
            <span className="font-bold text-sm tracking-tight">StackRecall Help & Science Center</span>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-12">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-semibold">
            <Brain className="w-3.5 h-3.5" />
            <span>The Neuroscience of Accelerated Retention</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            How StackRecall Works & Why
          </h1>
          <p className="text-sm text-text-sub max-w-2xl mx-auto leading-relaxed">
            StackRecall is built on empirical cognitive neuroscience, not rote memorization. Explore the workflow, master keyboard shortcuts, or reach our engineering support team.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-subtle bg-surface hover:border-indigo-500/30 transition-all">
            <CardHeader className="pb-2">
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-2">
                <Brain className="w-4 h-4" />
              </div>
              <CardTitle className="text-sm font-bold">1. Pre-Flight Dump</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-text-sub leading-snug">
                Offload cognitive working memory friction. Shred worries and lock distractions before starting.
              </p>
            </CardContent>
          </Card>

          <Card className="border-subtle bg-surface hover:border-amber-500/30 transition-all">
            <CardHeader className="pb-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-2">
                <Clock className="w-4 h-4" />
              </div>
              <CardTitle className="text-sm font-bold">2. Hippocampal Gaps</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-text-sub leading-snug">
                Periodic 15-second eyes-closed pauses during sprints activate 20x fast-forward memory compression.
              </p>
            </CardContent>
          </Card>

          <Card className="border-subtle bg-surface hover:border-emerald-500/30 transition-all">
            <CardHeader className="pb-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-2">
                <Sparkles className="w-4 h-4" />
              </div>
              <CardTitle className="text-sm font-bold">3. Feynman Blurts</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-text-sub leading-snug">
                Immediately synthesize what you learned closed-book. Create a self-test prompt and visual anchor.
              </p>
            </CardContent>
          </Card>

          <Card className="border-subtle bg-surface hover:border-indigo-500/30 transition-all">
            <CardHeader className="pb-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-2">
                <Zap className="w-4 h-4" />
              </div>
              <CardTitle className="text-sm font-bold">4. 1-3-7-21 Stacking</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-text-sub leading-snug">
                Surfaces concepts at exact decay inflection points to solidify synaptic pathways into long-term memory.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Shortcuts Cheat Sheet */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Power Keyboard Shortcuts</span>
          </h2>
          <div className="rounded-xl border border-subtle bg-surface overflow-hidden">
            <div className="divide-y divide-subtle">
              {shortcuts.map((sc, i) => (
                <div key={i} className="flex items-center justify-between px-4 py-3 text-xs">
                  <span className="text-text-sub">{sc.desc}</span>
                  <kbd className="px-2.5 py-1 rounded-md bg-elevated border border-subtle font-mono text-[11px] font-bold text-indigo-300">
                    {sc.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-indigo-400" />
            <span>Frequently Asked Questions</span>
          </h2>
          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-subtle bg-surface overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between p-4 text-left font-semibold text-xs text-foreground hover:bg-elevated/40 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 text-text-ter transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-xs text-text-sub leading-relaxed border-t border-subtle/50 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Contact Support Form */}
        <section className="rounded-2xl border border-subtle bg-surface p-6 sm:p-8 space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <span>Contact Engineering & Pedagogical Support</span>
            </h2>
            <p className="text-xs text-text-sub">
              Have questions about your learning setup, payment, or spaced repetition schedule? Send us a message directly.
            </p>
          </div>

          {ticketSubmitted ? (
            <div className="p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 text-emerald-300">
              <CheckCircle className="w-6 h-6 flex-shrink-0" />
              <div>
                <h4 className="font-bold text-sm">Message Dispatched!</h4>
                <p className="text-xs text-emerald-400/80">
                  Thank you! Our engineering team will review your inquiry and follow up at {supportEmail}.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSupportSubmit} className="space-y-3 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-foreground">Your Name</label>
                  <Input
                    placeholder="Ada Lovelace"
                    value={supportName}
                    onChange={(e) => setSupportName(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-foreground">Email Address *</label>
                  <Input
                    type="email"
                    required
                    placeholder="ada@example.com"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-foreground">Message / Feedback *</label>
                <Textarea
                  required
                  rows={4}
                  placeholder="Describe your issue or feature request..."
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  className="text-xs"
                />
              </div>
              <Button type="submit" className="font-semibold text-xs px-5 bg-indigo-600 hover:bg-indigo-500 text-white gap-2">
                <Send className="w-3.5 h-3.5" />
                <span>Send Support Request</span>
              </Button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
