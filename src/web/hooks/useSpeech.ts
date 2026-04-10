import { useState, useCallback, useRef, useEffect } from 'react';
import type { LanguageCode } from '@/types';

// Speech Recognition type
type SpeechRecognitionType = typeof window.SpeechRecognition | typeof window.webkitSpeechRecognition;

interface UseSpeechReturn {
  isRecording: boolean;
  isPlaying: boolean;
  transcript: string;
  error: string | null;
  startRecording: () => void;
  stopRecording: () => void;
  speak: (text: string, lang: LanguageCode) => void;
  stopSpeaking: () => void;
  supported: boolean;
}

export const useSpeech = (): UseSpeechReturn => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);
  
  const recognitionRef = useRef<InstanceType<SpeechRecognitionType> | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    // Check for Speech Recognition support
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      setSupported(false);
      setError('浏览器不支持语音识别功能');
      return;
    }

    // Check for Speech Synthesis support
    if (!window.speechSynthesis) {
      setSupported(false);
      setError('浏览器不支持语音合成功能');
      return;
    }

    synthRef.current = window.speechSynthesis;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const getLangCode = (lang: LanguageCode): string => {
    const langMap: Record<LanguageCode, string> = {
      zh: 'zh-CN',
      en: 'en-US',
      my: 'my-MM',
    };
    return langMap[lang] || 'zh-CN';
  };

  const startRecording = useCallback(() => {
    if (!supported) {
      setError('语音识别不支持');
      return;
    }

    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) return;

    try {
      recognitionRef.current = new SpeechRecognitionAPI();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = getLangCode('zh'); // Default to Chinese

      recognitionRef.current.onstart = () => {
        setIsRecording(true);
        setError(null);
        setTranscript('');
      };

      recognitionRef.current.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        setTranscript(finalTranscript || interimTranscript);
      };

      recognitionRef.current.onerror = (event) => {
        setError(`语音识别错误: ${event.error}`);
        setIsRecording(false);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current.start();
    } catch (err) {
      setError('启动录音失败');
    }
  }, [supported]);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
  }, []);

  const speak = useCallback((text: string, lang: LanguageCode) => {
    if (!synthRef.current) {
      setError('语音合成不支持');
      return;
    }

    // Cancel any ongoing speech
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = getLangCode(lang);
    utterance.rate = 0.9; // Slightly slower for clarity

    utterance.onstart = () => {
      setIsPlaying(true);
    };

    utterance.onend = () => {
      setIsPlaying(false);
    };

    utterance.onerror = () => {
      setIsPlaying(false);
      setError('语音播放失败');
    };

    synthRef.current.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (synthRef.current) {
      synthRef.current.cancel();
    }
    setIsPlaying(false);
  }, []);

  return {
    isRecording,
    isPlaying,
    transcript,
    error,
    startRecording,
    stopRecording,
    speak,
    stopSpeaking,
    supported,
  };
};
