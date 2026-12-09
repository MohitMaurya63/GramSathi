import React, { useState, useRef, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import VoiceSearch from '../../components/common/VoiceSearch';
import { useLocationContext } from '../../context/LocationContext';
import { Bot, Send, User, Sparkles, Volume2, VolumeX, Copy, Check } from 'lucide-react';
import { toast } from 'react-hot-toast';

// Clean inline markdown renderer (bold, headings, bullets — zero raw ** or *)
const renderInlineBold = (line) => {
  const parts = line.split(/\*\*(.+?)\*\*/g);
  return parts.map((part, i) =>
    i % 2 === 1
      ? <strong key={i} className="font-semibold text-slate-900 dark:text-white">{part}</strong>
      : part.replace(/\*/g, '')
  );
};

const renderFormattedMessage = (text = '') => {
  const lines = String(text).split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        // Heading (### or ##)
        if (/^#{1,3}\s+/.test(line)) {
          return (
            <h4 key={idx} className="text-xs font-bold text-slate-900 dark:text-white pt-1">
              {renderInlineBold(line.replace(/^#{1,3}\s+/, ''))}
            </h4>
          );
        }

        // Bullet point (* or - or •)
        if (/^(\*|-|•)\s+/.test(line)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
              <span className="flex-1">{renderInlineBold(line.replace(/^(\*|-|•)\s+/, ''))}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
};

const AIAssistant = () => {
  const { i18n } = useTranslation();
  const isHi = i18n.language?.startsWith('hi');
  const { user } = useSelector((s) => s.auth);
  const { state: ctxState, district: ctxDistrict, village: ctxVillage, coords } = useLocationContext();

  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'नमस्ते! मैं ग्राम साथी एआई सहायक हूँ। सरकारी योजनाओं, खेती-किसानी, मंडी भाव, ट्रैक्टर बुकिंग या SOS आपातकालीन मदद के बारे में मुझसे पूछें।'
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [loading, setLoading] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState(null);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const bottomRef = useRef(null);

  const quickPrompts = [
    {
      text: isHi ? 'खेती की योजनाएं' : 'Farming Schemes',
      prompt: 'मुख्य सरकारी कृषि योजनाएं और ग्राम साथी पर पात्रता जांच कैसे करें?'
    },
    {
      text: isHi ? 'ट्रैक्टर व सेवाएं' : 'Tractor & Services',
      prompt: 'ट्रैक्टर बुकिंग और किराये की जानकारी दें।'
    },
    {
      text: isHi ? 'आज का मंडी भाव' : 'Latest Mandi Rates',
      prompt: 'आज का मंडी भाव कैसे देखें और प्राइस अलर्ट कैसे लगाएं?'
    },
    {
      text: isHi ? 'आपातकालीन व SOS मदद' : 'Emergency & SOS',
      prompt: 'आपातकालीन नंबर और ग्राम साथी के SOS बटन की पूरी जानकारी दें।'
    }
  ];

  useEffect(() => {
    document.title = isHi ? 'एआई ग्राम सहायक | ग्राम साथी' : 'AI Village Assistant | GramSathi';
  }, [isHi]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const toggleSpeak = (text, idx) => {
    if (!('speechSynthesis' in window)) {
      toast.error(isHi ? 'इस ब्राउज़र में आवाज़ सुविधा उपलब्ध नहीं है' : 'Voice readout is not supported on this browser');
      return;
    }
    if (speakingIdx === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = String(text).replace(/[#*_`]+/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voices = window.speechSynthesis.getVoices();
    const hindiVoice = voices.find((v) => /hi[-_]?IN/i.test(v.lang));
    if (hindiVoice) utterance.voice = hindiVoice;
    utterance.lang = hindiVoice ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;
    utterance.onend = () => setSpeakingIdx(null);
    utterance.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopy = (text, idx) => {
    const cleanText = String(text).replace(/[#*_`]+/g, '');
    navigator.clipboard?.writeText(cleanText);
    setCopiedIdx(idx);
    toast.success(isHi ? 'जवाब कॉपी हो गया' : 'Reply copied');
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const handleSend = async (messageText) => {
    const textToSend = messageText || inputVal;
    if (!textToSend.trim()) return;

    const historyToSend = messages.slice(-4);
    setMessages(prev => [...prev, { sender: 'user', text: textToSend }]);
    setInputVal('');
    setLoading(true);

    const activeDistrict = ctxDistrict || user?.district || '';
    const activeState = ctxState || user?.state || '';
    const sameDistrictAsProfile = !ctxDistrict || !user?.district || ctxDistrict.toLowerCase() === user.district.toLowerCase();
    const activeVillage = ctxVillage || (sameDistrictAsProfile ? (user?.village || '') : '');

    try {
      const response = await api.post('/ai/chat', {
        message: textToSend,
        history: historyToSend,
        location: {
          state: activeState,
          district: activeDistrict,
          village: activeVillage,
          lat: coords?.lat,
          lon: coords?.lon,
        },
      }, { timeout: 30000 });
      setMessages(prev => [...prev, { sender: 'bot', text: response.data.answer }]);
    } catch {
      toast.error(isHi ? 'AI सहायक से संपर्क नहीं हो पाया।' : 'Failed to connect to AI Assistant.');
      setMessages(prev => [...prev, { sender: 'bot', text: 'माफ़ी चाहूँगा, अभी सर्वर से संपर्क नहीं हो पा रहा है। कृपया थोड़ी देर बाद प्रयास करें।' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-3">
      <header className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0">
            <Bot className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">
              {isHi ? 'एआई ग्राम सहायक (GramSathi AI)' : 'AI Village Assistant (एआई ग्राम सहायक)'}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {isHi
                ? 'खेती-किसानी, मंडी भाव, सरकारी योजनाओं और SOS मदद के बारे में हिंदी या अंग्रेजी में पूछें'
                : 'Ask questions about agriculture, mandi rates, and schemes in Hindi or English'}
            </p>
          </div>
        </div>
      </header>

      {/* Full-Width Centered Chat Window */}
      <div className="flex flex-col h-[calc(100dvh-11rem)] md:h-[68vh] bg-card rounded-2xl border border-border overflow-hidden shadow-xs">
        {/* Messages container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-3 max-w-[88%] ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.sender === 'user'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}>
                {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div className="space-y-1">
                <div className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${msg.sender === 'user'
                  ? 'bg-emerald-600 text-white rounded-tr-none font-medium'
                  : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 rounded-tl-none border border-slate-200/80 dark:border-slate-700 shadow-xs'
                }`}>
                  {msg.sender === 'user' ? msg.text : renderFormattedMessage(msg.text)}
                </div>

                {msg.sender === 'bot' && (
                  <div className="flex items-center gap-2 pl-1">
                    {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                      <button
                        type="button"
                        onClick={() => toggleSpeak(msg.text, idx)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                          speakingIdx === idx
                            ? 'bg-amber-500 text-white'
                            : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                        }`}
                      >
                        {speakingIdx === idx ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3 text-emerald-600" />}
                        {speakingIdx === idx ? (isHi ? 'रोकें' : 'Stop') : (isHi ? 'सुनें' : 'Listen')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.text, idx)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                    >
                      {copiedIdx === idx ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      {copiedIdx === idx ? (isHi ? 'कॉपी हुआ' : 'Copied') : (isHi ? 'कॉपी' : 'Copy')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3 mr-auto max-w-[85%] animate-pulse">
              <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-slate-400" />
              </div>
              <div className="px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-tl-none text-xs border border-slate-200/80 dark:border-slate-700">
                {isHi ? 'एआई जवाब तैयार कर रहा है...' : 'AI is thinking...'}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Inline Quick Prompt Chips (wrapped cleanly so nothing clips) + Input Bar */}
        <div className="border-t border-border bg-slate-50/70 dark:bg-slate-900/50">
          <div className="px-3 pt-2.5 flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground shrink-0 pr-1">
              <Sparkles className="w-3 h-3 text-sky-500" /> {isHi ? 'पूछें:' : 'Try:'}
            </span>
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSend(qp.prompt)}
                disabled={loading}
                className="px-2.5 py-1 bg-card hover:bg-emerald-50 dark:hover:bg-emerald-950/50 border border-border hover:border-emerald-300 dark:hover:border-emerald-700 rounded-full text-[11px] font-medium text-foreground whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
              >
                {qp.text}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="p-3 flex items-center gap-2"
          >
            <div className="flex-1 relative">
              <Input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder={isHi ? 'अपना सवाल हिंदी या अंग्रेजी में लिखें...' : 'Type your question in Hindi or English...'}
                disabled={loading}
                className="w-full pr-12 rounded-xl"
              />
            </div>
            <VoiceSearch
              onSpeechResult={(result) => {
                setInputVal(result);
                handleSend(result);
              }}
            />
            <Button
              type="submit"
              disabled={loading || !inputVal.trim()}
              className="p-3 shrink-0 rounded-xl"
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
