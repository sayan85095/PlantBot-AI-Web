import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { 
  Bot, 
  Send, 
  Trash2, 
  Sparkles, 
  User, 
  Sprout, 
  RefreshCw, 
  MessageSquare,
  HelpCircle,
  ShieldAlert,
  Mic,
  MicOff,
  Volume2,
  VolumeX
} from 'lucide-react';
import api from '../services/api';

const SPEECH_LANG_MAP = {
  en: 'en-IN',
  bn: 'bn-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
  ja: 'ja-JP',
  ar: 'ar-SA',
};

const VOICE_LANG_OPTIONS = [
  { code: 'en-IN', label: 'English (EN)' },
  { code: 'bn-IN', label: 'বাংলা (Bengali)' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'ta-IN', label: 'தமிழ் (Tamil)' },
  { code: 'te-IN', label: 'తెలుగు (Telugu)' },
  { code: 'mr-IN', label: 'मराठी (Marathi)' },
  { code: 'gu-IN', label: 'ગુજરાતી (Gujarati)' },
  { code: 'fr-FR', label: 'Français (French)' },
  { code: 'de-DE', label: 'Deutsch (German)' },
  { code: 'es-ES', label: 'Español (Spanish)' },
  { code: 'ja-JP', label: '日本語 (Japanese)' },
  { code: 'ar-SA', label: 'العربية (Arabic)' },
];

const QUICK_VOICE_LANGS = [
  { code: 'en-IN', label: 'EN' },
  { code: 'bn-IN', label: 'বাংলা' },
  { code: 'hi-IN', label: 'हिन्दी' },
];

const ChatbotPage = () => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const [messages, setMessages] = useState([
    {
      id: 'init-1',
      role: 'assistant',
      text: t('chat.assistantGreeting')
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [voiceError, setVoiceError] = useState('');
  const [voiceLang, setVoiceLang] = useState(
    SPEECH_LANG_MAP[(i18n.language || 'en').split('-')[0]] || 'en-IN'
  );
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const baseTextRef = useRef('');

  const suggestedQuestions = t('chat.examples', { returnObjects: true });

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Sync voice typing language when app UI language changes
  useEffect(() => {
    const langKey = (i18n.language || 'en').split('-')[0];
    if (SPEECH_LANG_MAP[langKey]) {
      setVoiceLang(SPEECH_LANG_MAP[langKey]);
    }
  }, [i18n.language]);

  // Stop speech recognition & TTS if user leaves the page
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (_) {}
        recognitionRef.current = null;
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMsgId(null);
  };

  const toggleSpeakMessage = (msg) => {
    setVoiceError('');
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setVoiceError('Text-to-Speech is not supported in this browser.');
      return;
    }

    if (speakingMsgId === msg.id) {
      stopSpeaking();
      return;
    }

    stopSpeaking();
    const cleanText = (msg.text || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[#*_`>~]/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = voiceLang;
    utterance.rate = 0.96;

    const voices = window.speechSynthesis.getVoices();
    const langPrefix = voiceLang.split('-')[0].toLowerCase();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === voiceLang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onstart = () => setSpeakingMsgId(msg.id);
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);

    window.speechSynthesis.speak(utterance);
  };

  const stopVoiceTyping = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  const toggleVoiceTyping = () => {
    setVoiceError('');

    if (isListening) {
      stopVoiceTyping();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError('Voice typing is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = voiceLang;
      recognition.continuous = true;
      recognition.interimResults = true;

      baseTextRef.current = inputMessage.trim();

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceError('');
      };

      recognition.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = 0; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript + ' ';
          } else {
            interimTranscript += transcript;
          }
        }

        const spoken = (finalTranscript + interimTranscript).trim();
        const prefix = baseTextRef.current;
        setInputMessage(prefix ? `${prefix} ${spoken}`.trim() : spoken);
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError('Microphone permission denied. Please allow mic access from the browser address bar.');
        } else if (event.error === 'no-speech') {
          setVoiceError('No speech detected. Please click the mic and try speaking again.');
        } else if (event.error === 'audio-capture') {
          setVoiceError('No microphone device found on this computer.');
        } else {
          setVoiceError(`Voice typing error: ${event.error}`);
        }
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error(err);
      setVoiceError('Could not start voice typing. Please try again.');
      setIsListening(false);
    }
  };

  const hasProcessedInitial = useRef(false);

  // Handle initial prompt passed from detection page
  useEffect(() => {
    if (location.state?.initialMessage && !hasProcessedInitial.current) {
      hasProcessedInitial.current = true;
      const initialText = location.state.initialMessage;
      // Clear location state
      window.history.replaceState({}, document.title);
      sendMessage(initialText);
    }
  }, [location.state]);

  const sendMessage = async (textToSend) => {
    const text = textToSend || inputMessage;
    if (!text.trim() || loading) return;

    stopVoiceTyping();
    const userMsg = { id: Date.now().toString(), role: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    try {
      const res = await api.post('/chat', { message: text });
      const aiReply = res.data.response;
      setMessages((prev) => [
        ...prev,
        { id: (Date.now() + 1).toString(), role: 'assistant', text: aiReply }
      ]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: t('chat.connectError')
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    stopSpeaking();
    setMessages([
      {
        id: 'init-1',
        role: 'assistant',
        text: t('chat.clearedMessage')
      }
    ]);
  };

  return (
    <div className="min-h-screen py-10 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-green-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Bot className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">{t('chat.title')}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
                  Ollama • Gemma 3
                </span>
                <span className="text-xs text-slate-400">{t('chat.subtitle')}</span>
              </div>
            </div>
          </div>

          <button
            onClick={clearChat}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-slate-200 dark:border-slate-800 transition-colors"
          >
            <Trash2 className="w-4 h-4" /> {t('chat.clearChat')}
          </button>
        </div>

        {/* Suggested Prompts */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-emerald-500" /> {t('chat.suggestedQuestions')}
          </span>
          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => sendMessage(q)}
                disabled={loading}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-all text-left shadow-sm"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Chat History Box */}
        <div className="h-[480px] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6 overflow-y-auto space-y-4">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className={`flex items-start gap-3.5 ${
                msg.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              {/* Avatar */}
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-xs shadow-sm ${
                msg.role === 'user'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-emerald-600 text-white'
              }`}>
                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Bubble */}
              <div className={`max-w-[82%] p-4 rounded-2xl text-sm leading-relaxed space-y-2 ${
                msg.role === 'user'
                  ? 'bg-emerald-600 text-white font-medium rounded-tr-none'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none border border-slate-200/50 dark:border-slate-700/50'
              }`}>
                <p className="whitespace-pre-wrap">{msg.text}</p>
                {msg.role === 'assistant' && (
                  <div className="flex items-center justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => toggleSpeakMessage(msg)}
                      title={speakingMsgId === msg.id ? 'Stop speaking' : 'Listen to reply'}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        speakingMsgId === msg.id
                          ? 'bg-rose-500 text-white animate-pulse'
                          : 'bg-white/80 dark:bg-slate-900/80 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {speakingMsgId === msg.id ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" /> Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" /> Listen
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}

          {/* Typing Loading Indicator */}
          {loading && (
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-4 rounded-2xl rounded-tl-none bg-slate-100 dark:bg-slate-800 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse [animation-delay:0.2s]" />
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse [animation-delay:0.4s]" />
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold ml-2">{t('chat.gemmaThinking')}</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar with Voice Typing */}
        <div className="space-y-2">
          <div className="relative">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isListening ? 'Listening... speak now' : t('chat.placeholder')}
              rows="2"
              disabled={loading}
              className={`w-full pl-5 pr-28 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border focus:outline-none focus:ring-2 text-sm font-medium text-slate-900 dark:text-white resize-none shadow-lg transition-colors ${
                isListening
                  ? 'border-rose-500 focus:ring-rose-500'
                  : 'border-slate-300 dark:border-slate-700 focus:ring-emerald-500'
              }`}
            />
            <div className="absolute right-3 top-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={toggleVoiceTyping}
                disabled={loading}
                title={isListening ? 'Stop voice typing' : 'Start voice typing'}
                aria-label={isListening ? 'Stop voice typing' : 'Start voice typing'}
                className={`p-2.5 rounded-xl text-white shadow-md transition-all disabled:opacity-40 cursor-pointer ${
                  isListening
                    ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/30 animate-pulse'
                    : 'bg-slate-700 hover:bg-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 shadow-slate-900/20'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => sendMessage()}
                disabled={!inputMessage.trim() || loading}
                title="Send message"
                aria-label="Send message"
                className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white shadow-md shadow-emerald-600/30 transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Voice Language Switcher + Live Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <Mic className={`w-3.5 h-3.5 ${isListening ? 'text-rose-500 animate-pulse' : 'text-emerald-500'}`} />
              <span>Voice lang:</span>
              {QUICK_VOICE_LANGS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  disabled={isListening}
                  onClick={() => setVoiceLang(opt.code)}
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                    voiceLang === opt.code
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              <select
                value={voiceLang}
                disabled={isListening}
                onChange={(e) => setVoiceLang(e.target.value)}
                aria-label="Select voice typing language"
                className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-60 cursor-pointer"
              >
                {VOICE_LANG_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {isListening && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-500">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                Listening... Click mic again to stop
              </span>
            )}
            {!isListening && voiceError && (
              <span className="text-xs font-semibold text-rose-500">{voiceError}</span>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default ChatbotPage;
