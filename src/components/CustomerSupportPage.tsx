import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Copy, HeadphonesIcon, Send } from 'lucide-react';
import type { CustomerAccount, SupportTicket } from '../types.ts';
import { parseApiJson } from '../utils/format.ts';

export function CustomerSupportPage({
  currentCustomer,
  initialSubject = '',
  onBack,
  onOpenPortalTickets,
}: {
  currentCustomer?: CustomerAccount | null;
  initialSubject?: string;
  onBack: () => void;
  onOpenPortalTickets?: () => void;
}) {
  const [name, setName] = useState(currentCustomer?.name || '');
  const [email, setEmail] = useState(currentCustomer?.email || '');
  const [phone, setPhone] = useState(currentCustomer?.phone || '');
  const [orderRef, setOrderRef] = useState('');
  const [subject, setSubject] = useState(initialSubject);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [createdTicket, setCreatedTicket] = useState<SupportTicket | null>(null);
  const [copied, setCopied] = useState('');

  // Guest Ticket Lookup
  const [lookupNumber, setLookupNumber] = useState('');
  const [lookupToken, setLookupToken] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [foundTicket, setFoundTicket] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');

  async function handleSubmitTicket(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/support/tickets', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ORIFLAME-Store' },
        body: JSON.stringify({ name, email, phone, orderRef, subject: subject || 'General Support', message }),
      });
      const json = await parseApiJson<{ ticket: SupportTicket; error?: string }>(res);
      if (!res.ok) throw new Error(json.error || 'Could not submit request.');
      setCreatedTicket(json.ticket);
      setMessage('');
      setSubject('');
      setOrderRef('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setLookupError('');
    setFoundTicket(null);
    setLookupBusy(true);
    try {
      const qs = new URLSearchParams({ ticketNumber: lookupNumber.trim(), token: lookupToken.trim() });
      const res = await fetch(`/api/support/tickets/lookup?${qs.toString()}`);
      const json = await parseApiJson<{ ticket: SupportTicket; error?: string }>(res);
      if (!res.ok) throw new Error(json.error || 'Ticket not found.');
      setFoundTicket(json.ticket);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Lookup failed.');
    } finally {
      setLookupBusy(false);
    }
  }

  async function handleGuestReply(e: React.FormEvent) {
    e.preventDefault();
    if (!foundTicket || !replyText.trim()) return;
    try {
      const res = await fetch('/api/support/tickets/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketNumber: foundTicket.ticketNumber, token: lookupToken.trim(), message: replyText.trim() }),
      });
      const json = await parseApiJson<{ ticket?: SupportTicket; error?: string }>(res);
      if (res.ok && json.ticket) {
        setFoundTicket(json.ticket);
        setReplyText('');
      } else {
        setLookupError(json.error || 'Could not send reply.');
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Could not send reply.');
    }
  }

  const copy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(label);
      setTimeout(() => setCopied(''), 2000);
    }).catch(() => {});
  };

  return (
    <section className="mx-auto max-w-5xl px-5 py-10 md:py-14 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.1em] text-[#8C5B69] hover:text-[#4A1525] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Storefront
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Submit Support Ticket */}
        <div className="lg:col-span-7 rounded-2xl border border-[#F0CFD8] bg-white p-6 md:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FAE8EE] text-[#9E4A5C]">
              <HeadphonesIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif text-2xl text-[#4A1525]">Customer Support</h1>
              <p className="text-xs text-[#8C5B69]">Submit an enquiry anytime — no login required. Replies appear inside your ticket.</p>
            </div>
          </div>

          {createdTicket ? (
            <div className="space-y-4 rounded-xl border border-[#CDE6DC] bg-[#F4FBF8] p-5 text-sm">
              <div className="flex items-center gap-2 text-[#014D40]">
                <CheckCircle2 className="h-5 w-5" />
                <span className="font-semibold">Support Ticket Created!</span>
              </div>
              <p className="text-xs text-[#4A5E56]">
                Save both references below to view our team&apos;s reply securely anytime.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-white border border-[#CDE6DC] p-3 flex items-center justify-between gap-2">
                  <div>
                    <span className="block text-[#8C5B69] uppercase">Ticket ID</span>
                    <span className="font-mono font-semibold text-[#4A1525]">{createdTicket.ticketNumber}</span>
                  </div>
                  <button type="button" onClick={() => copy(createdTicket.ticketNumber, 'Ticket ID copied')} className="text-[#014D40] cursor-pointer">
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
                {createdTicket.accessToken && (
                  <div className="rounded-lg bg-white border border-[#CDE6DC] p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-[#8C5B69] uppercase">Access Token</span>
                      <span className="font-mono text-[11px] truncate block text-[#4A1525]">{createdTicket.accessToken}</span>
                    </div>
                    <button type="button" onClick={() => copy(createdTicket.accessToken!, 'Access token copied')} className="text-[#014D40] shrink-0 cursor-pointer">
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
              {copied && <p className="text-xs text-[#014D40] font-medium">{copied}</p>}
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setLookupNumber(createdTicket.ticketNumber);
                    setLookupToken(createdTicket.accessToken || '');
                    setCreatedTicket(null);
                  }}
                  className="rounded-lg bg-[#014D40] px-4 py-2 text-xs uppercase text-white cursor-pointer"
                >
                  Open Ticket
                </button>
                {currentCustomer && onOpenPortalTickets && (
                  <button
                    type="button"
                    onClick={onOpenPortalTickets}
                    className="rounded-lg border border-[#014D40] px-4 py-2 text-xs uppercase text-[#014D40] cursor-pointer"
                  >
                    View My Tickets
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCreatedTicket(null)}
                  className="rounded-lg border border-[#F0CFD8] px-4 py-2 text-xs text-[#4A1525] cursor-pointer"
                >
                  New Enquiry
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitTicket} className="space-y-3.5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name *" className="rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address *" className="rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5" />
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone Number" className="rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5" />
                <input value={orderRef} onChange={(e) => setOrderRef(e.target.value)} placeholder="Order / Tracking ID (Optional)" className="rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5 font-mono uppercase" />
              </div>
              <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject *" className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5" />
              <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help you today?" className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5" />
              {error && <p className="text-xs text-[#B4234E]">{error}</p>}
              <button type="submit" disabled={busy} className="w-full rounded-lg bg-[#4A1525] py-3 text-xs font-medium uppercase tracking-[0.12em] text-[#FFF5F7] hover:bg-[#380D1B] cursor-pointer disabled:opacity-60">
                {busy ? 'Submitting...' : 'Submit Support Request'}
              </button>
            </form>
          )}
        </div>

        {/* Guest Ticket Lookup */}
        <div className="lg:col-span-5 rounded-2xl border border-[#F0CFD8] bg-[#FFF5F7] p-6 space-y-4">
          <div>
            <h2 className="font-serif text-xl text-[#4A1525]">Check Existing Ticket</h2>
            <p className="text-xs text-[#8C5B69] mt-0.5">Guest customers can securely check replies using their Ticket ID and Access Token.</p>
          </div>
          <form onSubmit={handleLookup} className="space-y-3 text-sm">
            <input required value={lookupNumber} onChange={(e) => setLookupNumber(e.target.value)} placeholder="Ticket ID (e.g. SUP-2026-AB12C)" className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5 font-mono uppercase" />
            <input required value={lookupToken} onChange={(e) => setLookupToken(e.target.value)} placeholder="Private Access Token" className="w-full rounded-lg border border-[#F0CFD8] bg-white px-3.5 py-2.5 font-mono text-xs" />
            {lookupError && <p className="text-xs text-[#B4234E]">{lookupError}</p>}
            <button type="submit" disabled={lookupBusy} className="w-full rounded-lg border border-[#9E4A5C] bg-white py-2.5 text-xs font-medium uppercase tracking-[0.1em] text-[#9E4A5C] hover:bg-[#FAE8EE] cursor-pointer">
              {lookupBusy ? 'Checking...' : 'View Ticket'}
            </button>
          </form>

          {currentCustomer && onOpenPortalTickets && (
            <button type="button" onClick={onOpenPortalTickets} className="w-full text-center text-xs text-[#014D40] hover:underline cursor-pointer">
              Signed in? View all my tickets in Customer Dashboard →
            </button>
          )}

          {foundTicket && (
            <div className="rounded-xl border border-[#F0CFD8] bg-white p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-[#4A1525]">{foundTicket.ticketNumber}</span>
                <span className="rounded-full bg-[#FAE8EE] px-2.5 py-0.5 text-[#9E4A5C] font-medium">{foundTicket.status}</span>
              </div>
              <p className="font-medium text-[#4A1525]">{foundTicket.subject}</p>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {foundTicket.messages.map((m) => (
                  <div key={m.id} className={`rounded-lg p-2.5 ${m.senderRole === 'admin' ? 'bg-[#F4FBF8] border border-[#CDE6DC]' : 'bg-[#FFF5F7]'}`}>
                    <p className="font-semibold text-[#4A1525]">{m.senderName} ({m.senderRole === 'admin' ? 'Support Team' : 'You'})</p>
                    <p className="mt-1 text-[#6B3C49]">{m.body}</p>
                    <p className="mt-1 text-[10px] text-[#8C5B69]">{new Date(m.createdAt).toLocaleString()}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleGuestReply} className="flex gap-2">
                <input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Write a reply..." className="flex-1 rounded-lg border border-[#F0CFD8] px-3 py-2 text-xs" />
                <button type="submit" className="inline-flex items-center justify-center rounded-lg bg-[#4A1525] px-3 text-white cursor-pointer">
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
