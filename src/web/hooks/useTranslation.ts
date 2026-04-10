import { useState, useCallback } from 'react';
import type { LanguageCode, TranslationResult } from '@/types';
import { useTranslationStore } from '@/store/translationStore';

// Simulated translation service - in production, this would call actual AI APIs
const simulateTranslation = async (
  text: string,
  sourceLang: LanguageCode,
  targetLang: LanguageCode
): Promise<TranslationResult> => {
  // This is a mock translation - in real implementation, this would call GLM-5, Deepseek, etc.
  const mockTranslations: Record<string, Record<string, string>> = {
    'zh-my': {
      '你好': 'မင်္ဂလာပါ',
      '谢谢': 'ကျေးဇူးတင်ပါတယ်',
      '需要帮助吗': 'အကူအညီလိုလား',
      '我是中国救援队': 'ကျွန်တော်တရုတ်ကယ်ဆယ်ရေးအဖွဲ့ဖြစ်တယ်',
      '你还好吗': 'သင်အဆင်ပြေလား',
      '坚持住': 'ခိုင်ခံ့စွာရပ်တည်ပါ',
      '救援马上到': 'ကယ်ဆယ်ရေးအမြန်ရောက်လာပါမယ်',
    },
    'my-zh': {
      'မင်္ဂလာပါ': '你好',
      'ကျေးဇူးတင်ပါတယ်': '谢谢',
      'အကူအညီလိုလား': '需要帮助吗',
      'ကျွန်တော်တရုတ်ကယ်ဆယ်ရေးအဖွဲ့ဖြစ်တယ်': '我是中国救援队',
    },
    'zh-en': {
      '你好': 'Hello',
      '谢谢': 'Thank you',
      '需要帮助吗': 'Do you need help?',
      '我是中国救援队': 'I am from the Chinese rescue team',
    },
    'en-zh': {
      'Hello': '你好',
      'Thank you': '谢谢',
      'Do you need help?': '需要帮助吗',
      'I am from the Chinese rescue team': '我是中国救援队',
    },
  };

  const key = `${sourceLang}-${targetLang}`;
  const translations = mockTranslations[key] || {};
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 800));
  
  const translatedText = translations[text] || `[${targetLang.toUpperCase()}] ${text}`;
  
  return {
    id: Date.now().toString(),
    sourceText: text,
    targetText: translatedText,
    sourceLang,
    targetLang,
    modelUsed: 'GLM-5',
    confidence: 0.95,
    alternatives: [],
    timestamp: Date.now(),
    isFavorite: false,
  };
};

interface UseTranslationReturn {
  translate: (text: string) => Promise<void>;
  isTranslating: boolean;
  error: string | null;
  result: TranslationResult | null;
}

export const useTranslation = (): UseTranslationReturn => {
  const [result, setResult] = useState<TranslationResult | null>(null);
  const { sourceLang, targetLang, setIsTranslating, setError, addToHistory } = useTranslationStore();

  const translate = useCallback(async (text: string) => {
    if (!text.trim()) {
      setError('请输入要翻译的文本');
      return;
    }

    setIsTranslating(true);
    setError(null);

    try {
      const translationResult = await simulateTranslation(text, sourceLang, targetLang);
      setResult(translationResult);
      addToHistory(translationResult);
    } catch (err) {
      setError('翻译失败，请重试');
    } finally {
      setIsTranslating(false);
    }
  }, [sourceLang, targetLang, setIsTranslating, setError, addToHistory]);

  return {
    translate,
    isTranslating: useTranslationStore(state => state.isTranslating),
    error: useTranslationStore(state => state.error),
    result,
  };
};
