import { useState, useRef, useCallback } from 'react';
import { Mic, Image, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSpeech } from '@/hooks/useSpeech';
import type { LanguageCode } from '@/types';

interface TranslationInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  sourceLang: LanguageCode;
  isTranslating: boolean;
  placeholder?: string;
  className?: string;
}

export const TranslationInput = ({
  value,
  onChange,
  onSubmit,
  sourceLang,
  isTranslating,
  placeholder = '请输入要翻译的文本...',
  className,
}: TranslationInputProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { isRecording, transcript, startRecording, stopRecording, supported: speechSupported } = useSpeech();

  // Auto-resize textarea
  const handleInput = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit();
    }
  };

  const handleMicClick = () => {
    if (isRecording) {
      stopRecording();
      if (transcript) {
        onChange(transcript);
      }
    } else {
      startRecording();
    }
  };

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview(event.target?.result as string);
        // In real implementation, this would trigger OCR
        onChange('[图片内容识别中...]');
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setImagePreview(null);
    onChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview(event.target?.result as string);
        onChange('[图片内容识别中...]');
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div
      className={cn(
        'relative bg-white rounded-2xl border-2 transition-all duration-200',
        isDragging ? 'border-orange-500 bg-orange-50' : 'border-gray-200',
        className
      )}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      {/* Image Preview */}
      {imagePreview && (
        <div className="relative m-4 mb-0">
          <img
            src={imagePreview}
            alt="Preview"
            className="max-h-32 rounded-lg object-cover"
          />
          <button
            onClick={clearImage}
            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Text Input */}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        placeholder={isRecording ? '正在录音...' : placeholder}
        disabled={isTranslating || isRecording}
        className={cn(
          'w-full p-4 bg-transparent border-none resize-none focus:outline-none',
          'text-gray-900 placeholder-gray-400',
          'min-h-[120px] max-h-[200px]'
        )}
      />

      {/* Recording Indicator */}
      {isRecording && (
        <div className="absolute inset-0 bg-orange-50/90 flex items-center justify-center rounded-2xl">
          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="text-lg font-medium text-gray-900">正在录音...</span>
            </div>
            <div className="text-gray-600 max-w-xs text-center">{transcript || '请说话'}</div>
            <button
              onClick={handleMicClick}
              className="px-6 py-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
            >
              停止录音
            </button>
          </div>
        </div>
      )}

      {/* Bottom Toolbar */}
      <div className="flex items-center justify-between px-4 pb-4">
        <div className="flex items-center gap-2">
          {/* Voice Button */}
          <button
            onClick={handleMicClick}
            disabled={!speechSupported || isTranslating}
            className={cn(
              'p-2 rounded-lg transition-all duration-200',
              isRecording
                ? 'bg-red-100 text-red-600'
                : 'hover:bg-gray-100 text-gray-600 disabled:opacity-50'
            )}
            title="语音输入"
          >
            <Mic className={cn('w-5 h-5', isRecording && 'animate-pulse')} />
          </button>

          {/* Image Button */}
          <button
            onClick={handleImageClick}
            disabled={isTranslating || isRecording}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors disabled:opacity-50"
            title="图片翻译"
          >
            <Image className="w-5 h-5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Character Count & Submit */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400">
            {value.length} / 5000
          </span>
          <button
            onClick={onSubmit}
            disabled={!value.trim() || isTranslating || isRecording}
            className={cn(
              'px-6 py-2 rounded-lg font-medium transition-all duration-200',
              'bg-gradient-to-r from-orange-500 to-orange-600 text-white',
              'hover:from-orange-600 hover:to-orange-700',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'shadow-lg shadow-orange-500/30'
            )}
          >
            {isTranslating ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                翻译中
              </span>
            ) : (
              '翻译'
            )}
          </button>
        </div>
      </div>

      {/* Drag Overlay */}
      {isDragging && (
        <div className="absolute inset-0 bg-orange-500/10 border-2 border-dashed border-orange-500 rounded-2xl flex items-center justify-center">
          <div className="text-center">
            <Image className="w-12 h-12 text-orange-500 mx-auto mb-2" />
            <p className="text-orange-700 font-medium">拖放图片到这里</p>
          </div>
        </div>
      )}
    </div>
  );
};
