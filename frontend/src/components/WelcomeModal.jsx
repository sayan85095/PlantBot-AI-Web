import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sprout, Sparkles, X, Scan, Bot, FileText, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const WelcomeModal = () => {
  const { welcomePopup, clearWelcome } = useAuth();
  const navigate = useNavigate();

  // Allow closing with Escape key
  useEffect(() => {
    if (!welcomePopup) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') clearWelcome();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [welcomePopup, clearWelcome]);

  const handlePrimaryAction = () => {
    const type = welcomePopup?.type;
    clearWelcome();
    if (type === 'verified') {
      navigate('/login');
    } else {
      navigate('/detect');
    }
  };

  const isRegister = welcomePopup?.type === 'register';
  const isVerified = welcomePopup?.type === 'verified';
  const displayName = welcomePopup?.name ? welcomePopup.name.split(' ')[0] : 'there';

  const badgeText = isRegister
    ? 'Account Created'
    : isVerified
      ? 'Email Verified'
      : 'Signed In';

  const title = isRegister
    ? `Welcome to PlantBot AI, ${displayName}!`
    : isVerified
      ? `Welcome, ${displayName}!`
      : `Welcome back, ${displayName}!`;

  const subtitle = isRegister
    ? 'Your new account is all set. Start scanning plant leaves, chatting with our 12-language AI Assistant, and tracking crop health.'
    : isVerified
      ? 'Your email has been verified successfully. Sign in now to unlock AI disease scanning, voice chat, and PDF reports.'
      : 'Great to see you again! Your dashboard, recent scans, and multilingual AI assistant are ready.';

  return (
    <AnimatePresence>
      {welcomePopup && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={clearWelcome}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xl shadow-emerald-950/30 overflow-hidden"
          >
            {/* Top gradient accent bar */}
            <div className="h-2 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-green-500" />

            {/* Close button */}
            <button
              type="button"
              onClick={clearWelcome}
              aria-label="Close welcome popup"
              className="absolute top-5 right-5 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="p-7 sm:p-8 text-center space-y-5">
              {/* Animated icon badge */}
              <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
                <div className="absolute inset-0 rounded-3xl bg-emerald-500/20 blur-xl animate-pulse" />
                <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 text-white flex items-center justify-center shadow-lg shadow-emerald-600/35">
                  <Sprout className="w-9 h-9 stroke-[2.2]" />
                </div>
                <span className="absolute -top-0.5 -right-0.5 w-7 h-7 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-md">
                  <Sparkles className="w-4 h-4" />
                </span>
              </div>

              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  {badgeText}
                </span>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white leading-tight">
                  {title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {subtitle}
                </p>
              </div>

              {/* Feature highlights */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 flex flex-col items-center gap-1">
                  <Scan className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">Leaf Scan</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 flex flex-col items-center gap-1">
                  <Bot className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">Voice AI</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 flex flex-col items-center gap-1">
                  <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">PDF Report</span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={clearWelcome}
                  className="flex-1 py-3 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {isVerified ? 'Close' : 'Continue'}
                </button>
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{isVerified ? 'Sign In Now' : 'Scan a Leaf'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default WelcomeModal;
