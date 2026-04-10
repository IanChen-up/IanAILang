import { Volume2, Copy, Star, Share2, Check } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { useSpeech } from '@/hooks/useSpeech';
import type { TranslationResult as TranslationResultType, LanguageCode } from '@/types';

interface TranslationResultProps {
  result: TranslationResultType;
  onFavorite?: (id: string) => void;
  className?: string;
}

export const TranslationResult = ({ result, onFavorite, className }: TranslationResultProps) => {
  const [copied, setCopied] = useState(false);
  const { isPlaying, speak, stopSpeaking } = useSpeech();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result.targetText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleSpeak = () => {
    if (isPlaying) {
      stopSpeaking();
    } else {
      speak(result.targetText, result.targetLang);
    }
  };

  const getLangName = (code: LanguageCode) => {
    const names: Record<LanguageCode, string> = {
      zh: '中文',
      en: 'English',
      my: 'မြန်မာ',
    };
    return names[code];
  };

  return (
    <div
      className={cn(
        'bg-gradient-to-br from-white to-gray-50 rounded-2xl border border-gray-200 overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50/50 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            {getLangName(result.targetLang)}
          </span>
          <span className="text-xs text-gray-400">|</span>
          <span className="text-xs text-gray-400">
            置信度: {Math.round(result.confidence * 100)}%
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleSpeak}
            className={cn(
              'p-2 rounded-lg transition-colors',
              isPlaying
                ? 'bg-orange-100 text-orange-600'
                : 'hover:bg-gray-100 text-gray-600'
            )}
            title={isPlaying ? '停止播放' : '朗读'}
          >
            <Volume2 className={cn('w-4 h-4', isPlaying && 'animate-pulse')} />
          </button>
          <button
            onClick={handleCopy}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
            title="复制"
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-600" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
          {onFavorite && (
            <button
              onClick={() => onFavorite(result.id)}
              className={cn(
                'p-2 rounded-lg transition-colors',
                result.isFavorite
                  ? 'bg-yellow-100 text-yellow-600'
                  : 'hover:bg-gray-100 text-gray-600'
              )}
              title={result.isFavorite ? '取消收藏' : '收藏'}
            >
              <Star className={cn('w-4 h-4', result.isFavorite && 'fill-current')} />
            </button>
          )}
          <button
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
            title="分享"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Translation Text */}
      <div className="p-4">
        <p className="text-lg text-gray-900 leading-relaxed whitespace-pre-wrap">
          {result.targetText}
        </p>
      </div>

      {/* Model Info */}
      <div className="px-4 py-2 bg-gray-50 border-t border-gray-100">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Powered by {result.modelUsed}</span>
          <span>{new Date(result.timestamp).toLocaleTimeString()}</span>
        </div>
      </div>

      {/* Alternatives */}
      {result.alternatives && result.alternatives.length > 0 && (
        <div className="px-4 py-3 bg-orange-50/50 border-t border-orange-100">
          <p className="text-xs font-medium text-orange-700 mb-2">其他翻译:</p>
          <div className="space-y-1">
            {result.alternatives.map((alt, index) => (
              <p key={index} className="text-sm text-gray-600">
                {index + 1}. {alt}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
