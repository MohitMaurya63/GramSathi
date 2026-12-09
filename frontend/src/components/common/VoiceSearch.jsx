import React, { useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { toast } from 'react-hot-toast';

const VoiceSearch = ({ onSpeechResult, compact = false }) => {
  const [listening, setListening] = useState(false);
  const isSupported = typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  if (!isSupported) {
    return null;
  }

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error('Voice search is not supported in this browser. Please use Chrome.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'hi-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      toast.success('Listening (बोलिए)...');
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setListening(false);
      toast.error('Could not hear clearly. Please try again.');
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.onresult = (event) => {
      const speechToText = event.results[0][0].transcript;
      toast.success(`"${speechToText}"`);
      if (onSpeechResult) {
        onSpeechResult(speechToText);
      }
    };

    recognition.start();
  };

  return (
    <button
      type="button"
      onClick={startListening}
      className={`transition-all flex items-center justify-center cursor-pointer ${
        compact
          ? `p-1.5 rounded-lg ${
              listening
                ? 'bg-red-500 text-white animate-pulse'
                : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
            }`
          : `p-2 rounded-xl border ${
              listening
                ? 'bg-red-500 border-red-500 text-white animate-pulse'
                : 'bg-secondary hover:bg-accent text-foreground border-border'
            }`
      }`}
      title="Bol Kar Khojein / Voice Search (Hindi & English)"
      aria-label="Voice Search"
    >
      {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
    </button>
  );
};

export default VoiceSearch;
