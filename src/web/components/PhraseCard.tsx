import { Volume2, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { useSpeech } from '@/hooks/useSpeech';
import type { PhraseTemplate, LanguageCode } from '@/types';

interface PhraseCardProps {
  phrase: PhraseTemplate;
  showLanguage?: LanguageCode;
  onTranslate?: (text: string, from: LanguageCode, to: LanguageCode) => void;
  className?: string;
}

export const PhraseCard = ({
  phrase,
  showLanguage = 'zh',
  onTranslate,
  className,
}: PhraseCardProps) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const { isPlaying, speak } = useSpeech();

  const handleCopy = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleSpeak = (text: string, lang: LanguageCode) => {
    speak(text, lang);
  };

  const getTextByLang = (lang: LanguageCode): string => {
    switch (lang) {
      case 'zh':
        return phrase.zh;
      case 'en':
        return phrase.en;
      case 'my':
        return phrase.my;
      default:
        return phrase.zh;
    }
  };

  const displayedText = getTextByLang(showLanguage);

  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-gray-200 p-4 transition-all duration-200',
        'hover:shadow-md hover:border-orange-200',
        className
      )}
    >
      {/* Category Tag */}
      <div className="flex items-center justify-between mb-3">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
          {phrase.category}
        </span>
        {phrase.pronunciation && (
          <span className="text-xs text-gray-400 italic">{phrase.pronunciation}</span>
        )}
      </div>

      {/* Main Text */}
      <p className="text-base font-medium text-gray-900 mb-3">{displayedText}</p>

      {/* All Languages */}
      <div className="space-y-2 mb-3">
        {showLanguage !== 'zh' && (
          <div className="flex items-start gap-2">
            <span className="text-xs font-medium text-gray-400 w-8">中文</span>
            <p className="text-sm text-gray-600 flex-1">{phrase.zh}</p>
          </div>
        )}
        {showLanguage !== 'en' && (
          <div className="flex items-start gap-2">
            <span className="text-xs font-medium text-gray-400 w-8">EN</span>
            <p className="text-sm text-gray-600 flex-1">{phrase.en}</p>
          </div>
        )}
        {showLanguage !== 'my' && (
          <div className="flex items-start gap-2">
            <span className="text-xs font-medium text-gray-400 w-8">မြန်မာ</span>
            <p className="text-sm text-gray-600 flex-1">{phrase.my}</p>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <div className="flex items-center gap-1">
          <button
            onClick={() => handleSpeak(phrase.zh, 'zh')}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
            title="朗读中文"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleSpeak(phrase.my, 'my')}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
            title="朗读缅甸语"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => handleCopy(displayedText, 'main')}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
            title="复制"
          >
            {copiedField === 'main' ? (
              <Check className="w-4 h-4 text-green-600" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
          {onTranslate && (
            <button
              onClick={() => onTranslate?.(phrase.zh, 'zh', 'my')}
              className="px-3 py-1 text-xs font-medium text-orange-600 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors"
            >
              翻译
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
