'use client';

import React, { useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { webApi } from '@/lib/api';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Support');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await webApi.submitContact({ name, email, topic, message });
      setSubmitted(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 py-6">
      <div className="md:col-span-5 space-y-5">
        <h1 className="text-3xl font-extrabold">Contact Us</h1>
        <p className="text-sm text-[#B8AEBB]">
          Questions about your account, safety, careers, or partnerships? Reach
          out to our team.
        </p>

        <div className="space-y-3 text-xs">
          {[
            { label: 'User Support', email: 'support@sudhirtutorials.me' },
            { label: 'Trust & Safety', email: 'support@sudhirtutorials.me' },
            { label: 'Careers & Partnerships', email: 'support@sudhirtutorials.me' },
          ].map((c, idx) => (
            <div
              key={`${c.label}-${idx}`}
              className="rounded-2xl border border-white/10 bg-[#191520] p-4 flex items-center gap-3"
            >
              <Mail className="w-4 h-4 text-[#FF7EB3]" />
              <div>
                <p className="text-[#B8AEBB]">{c.label}</p>
                <p className="font-semibold text-white">{c.email}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="md:col-span-7">
        {submitted ? (
          <div className="rounded-3xl border border-[#22C55E]/40 bg-[#191520] p-8 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-[#22C55E] mx-auto" />
            <h2 className="text-xl font-bold">Message Received</h2>
            <p className="text-sm text-[#B8AEBB]">
              Thanks, {name}. Our {topic.toLowerCase()} team will get back to you
              at {email}.
            </p>
            <button
              onClick={() => {
                setSubmitted(false);
                setName('');
                setEmail('');
                setMessage('');
              }}
              className="rounded-full bg-white/10 px-5 py-2 text-xs font-semibold"
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-white/10 bg-[#191520] p-6 space-y-4"
          >
            <div className="space-y-1">
              <label className="text-xs text-[#B8AEBB]">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#B8AEBB]">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#B8AEBB]">Topic</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3.5 py-2.5 text-sm"
              >
                <option value="Support">User Support</option>
                <option value="Safety">Trust &amp; Safety</option>
                <option value="Careers">Careers Application</option>
                <option value="Partnerships">Business &amp; Partnerships</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#B8AEBB]">Message</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we help?"
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3.5 py-2.5 text-sm"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] py-3 text-sm font-semibold disabled:opacity-45"
            >
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
