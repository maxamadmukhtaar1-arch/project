'use client';

import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { offlineDb, isSupabaseConfigured, supabase } from '@/lib/db';
import { LifeBuoy, Phone, Mail, Send, CheckCircle2, Copy, AlertTriangle, MessageSquare, Sparkles, X } from 'lucide-react';

interface HelpSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpSupportModal: React.FC<HelpSupportModalProps> = ({ isOpen, onClose }) => {
  const { t, language } = useLanguage();
  const { user, tenant } = useAuth();

  const [category, setCategory] = useState<'complaint' | 'suggestion' | 'feedback' | 'problem'>('feedback');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message || !subject) return;

    setIsSubmitting(true);
    try {
      const ticketData = {
        id: `ticket-${Math.random().toString(36).substring(2, 9)}`,
        user_id: user?.id || 'guest',
        tenant_id: tenant?.id || null,
        user_name: user?.name || 'User',
        email: contactEmail,
        phone: contactPhone,
        business_name: tenant?.name || 'NIDAAM User',
        category,
        subject,
        message,
        status: 'open',
        created_at: new Date().toISOString()
      };

      if (isSupabaseConfigured && supabase) {
        await supabase.from('support_tickets').insert(ticketData);
      } else {
        offlineDb.insert('support_tickets', ticketData, user?.id, 'SUPPORT_TICKET_SUBMITTED', { category, subject });
      }

      // Pre-fill mailto link to nidaambusinesssystem@gmail.com
      const mailtoUrl = `mailto:nidaambusinesssystem@gmail.com?subject=${encodeURIComponent(`[NIDAAM ${category.toUpperCase()}] ${subject}`)}&body=${encodeURIComponent(
        `Business: ${tenant?.name || 'N/A'}\nUser: ${user?.name || 'N/A'} (${contactEmail}, ${contactPhone})\nCategory: ${category}\n\nMessage:\n${message}`
      )}`;
      
      window.open(mailtoUrl, '_blank');

      setSubmittedSuccess(true);
      setTimeout(() => {
        setSubmittedSuccess(false);
        setSubject('');
        setMessage('');
        onClose();
      }, 2500);
    } catch (err) {
      console.error('Support ticket error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="glass-panel max-w-2xl w-full p-6 md:p-8 space-y-6 relative animate-in fade-in zoom-in duration-200 border border-slate-700/80 shadow-2xl">
        
        {/* Header */}
        <div className="flex justify-between items-start border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-brand-500/20">
              <LifeBuoy className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-white flex items-center gap-2">
                {t('help_support')}
                <span className="text-[10px] bg-brand-500/20 text-brand-400 px-2 py-0.5 rounded-full font-mono font-bold uppercase">
                  24/7 Priority
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">We are here to assist you with any questions or technical inquiries.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Immediate Assistance Banner */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-brand-950/40 to-slate-900 border border-brand-500/30 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-brand-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              {t('immediate_assistance')}
            </span>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-bold">
              Live Phone & Email
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Phone Card */}
            <div className="bg-slate-900/90 border border-slate-700/80 p-3.5 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-lg">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Direct Call</p>
                  <p className="text-sm font-mono font-extrabold text-white">0634651940</p>
                </div>
              </div>
              <div className="flex gap-1">
                <a
                  href="tel:0634651940"
                  className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-500 transition"
                >
                  Call
                </a>
                <button
                  onClick={() => handleCopy('0634651940', 'phone')}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs transition"
                  title="Copy Phone"
                >
                  {copiedField === 'phone' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Email Card */}
            <div className="bg-slate-900/90 border border-slate-700/80 p-3.5 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-brand-500/10 text-brand-400 rounded-lg">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="max-w-[140px] sm:max-w-none truncate">
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Email Desk</p>
                  <p className="text-xs font-mono font-bold text-slate-200 truncate" title="nidaambusinesssystem@gmail.com">
                    nidaambusinesssystem@gmail.com
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleCopy('nidaambusinesssystem@gmail.com', 'email')}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs transition"
                title="Copy Email"
              >
                {copiedField === 'email' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Success Alert */}
        {submittedSuccess && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-3 animate-in fade-in">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
            <div>
              <p className="font-bold text-sm">Message Sent Successfully!</p>
              <p className="text-slate-300 mt-0.5">Your inquiry has been submitted and routed to nidaambusinesssystem@gmail.com.</p>
            </div>
          </div>
        )}

        {/* Support Message Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Select Topic</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'feedback', label: t('send_feedback') },
                { id: 'suggestion', label: t('send_suggestion') },
                { id: 'complaint', label: t('send_complaint') },
                { id: 'problem', label: t('report_problem') }
              ].map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setCategory(item.id as any)}
                  className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                    category === item.id
                      ? 'bg-brand-600 text-white border-brand-500 shadow-md shadow-brand-600/20'
                      : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Your Email Address *</label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="name@business.com"
                className="w-full glass-input text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Your Phone Number</label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="0634651940"
                className="w-full glass-input text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Subject *</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Question regarding invoice printing or system feature"
              className="w-full glass-input text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Message Details *</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your suggestion, problem, or feedback in detail..."
              className="w-full glass-input text-xs resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="glass-btn text-xs py-2.5 px-6 font-semibold flex items-center gap-2"
            >
              {isSubmitting ? (
                <span>Sending...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit Support Request</span>
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
