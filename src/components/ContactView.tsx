import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useToast } from './ToastProvider';

export function ContactView() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || !subject.trim() || !message.trim()) {
      showToast('Please complete all fields with a valid email.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const data = await apiRequest<{ ticket: { id: string }; message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      setSubmittedId(data.ticket.id);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      showToast('Support ticket submitted successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#f4f8fc] dark:bg-[#08111f] min-h-[calc(100vh-72px)] py-12 lg:py-16">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-2">
          <span className="inline-block px-3 py-1 rounded-md bg-[#e7f7f5] dark:bg-[#123338] text-[#0f766e] dark:text-[#2dd4bf] text-xs font-bold">
            Contact &amp; Support
          </span>
          <h1 className="font-display text-[32px] sm:text-[38px] font-extrabold text-[#0b1f3a] dark:text-white tracking-[-0.025em]">
            We’re Here to Help 24/7
          </h1>
          <p className="text-[15px] text-[#556b88] dark:text-slate-400">
            Submit a support ticket for bookings, payments, or clinic partnerships. Every request is stored and tracked by our operations team.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-800 rounded-2xl p-6 space-y-4 card-surface">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#e7f7f5] dark:bg-[#123338] text-[#0d9488] flex items-center justify-center shrink-0">
                  <Phone className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#556b88] dark:text-slate-400">
                    24/7 Patient Helpline
                  </p>
                  <p className="font-display text-[17px] font-bold text-[#0b1f3a] dark:text-white tabular-nums">
                    +880 9612-004400
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#eef5fc] dark:bg-[#1a2b46] text-[#124d8c] dark:text-[#60a5fa] flex items-center justify-center shrink-0">
                  <Mail className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#556b88] dark:text-slate-400">
                    Support Email
                  </p>
                  <p className="text-[14.5px] font-semibold text-[#0b1f3a] dark:text-white">
                    support@medinova-care.example
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#e7f7f5] dark:bg-[#123338] text-[#0d9488] flex items-center justify-center shrink-0">
                  <MapPin className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#556b88] dark:text-slate-400">
                    Regional Hubs
                  </p>
                  <p className="text-sm text-[#0b1f3a] dark:text-slate-200">
                    Dhanmondi 27, Dhaka · Nasirabad, Chattogram · Zindabazar, Sylhet
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 p-5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
              <p className="text-xs sm:text-[13px] text-amber-900 dark:text-amber-100 leading-relaxed">
                <strong>Medical Emergency:</strong> Do not wait for a support ticket in urgent situations. Call Bangladesh National Emergency Service at <strong className="tabular-nums">999</strong> immediately.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white dark:bg-[#0f1b2e] border border-[#dce7f4] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4 card-surface"
          >
            <h2 className="font-display text-[20px] font-bold text-[#0b1f3a] dark:text-white">
              Submit a Support Ticket
            </h2>

            {submittedId && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Ticket received! Reference ID: <strong className="font-mono">{submittedId}</strong>
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#334b6b] dark:text-slate-300">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3.5 py-2.5 text-sm text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#0d9488]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#334b6b] dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3.5 py-2.5 text-sm text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#0d9488]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#334b6b] dark:text-slate-300">
                Subject
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Payment receipt inquiry or clinic onboarding"
                className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 px-3.5 py-2.5 text-sm text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#0d9488]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#334b6b] dark:text-slate-300">
                Message
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your question or issue..."
                className="w-full rounded-xl bg-[#f4f8fc] dark:bg-[#0b1629] border border-[#dce7f4] dark:border-slate-700 p-3.5 text-sm text-[#0b1f3a] dark:text-white focus:outline-none focus:border-[#0d9488]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0284c7] hover:from-[#0f766e] hover:to-[#0369a1] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Submit Support Ticket'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
