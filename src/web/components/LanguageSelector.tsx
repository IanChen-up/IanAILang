import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import type { LanguageCode, Language } from '@/types';
import { languages } from '@/data/languages';
import { cn } from '@/lib/utils';

interface LanguageSelectorProps {
  value: LanguageCode;
  onChange: (lang: LanguageCode) => void;
  label?: string;
  className?: string;
}

export const LanguageSelector = ({ value, onChange, label, className }: LanguageSelectorProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const selectedLang = languages.find(l => l.code === value) || languages[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (code: LanguageCode) => {
    onChange(code);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {label && (
        <label className="block text-xs font-medium text-gray-500 mb-1 uppercase tracking-wider">
          {label}
        </label>
      )}
      
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'w-full flex items-center justify-between gap-2 px-4 py-3',
          'bg-white border-2 border-gray-200 rounded-xl',
          'hover:border-orange-400 focus:border-orange-500 focus:outline-none',
          'transition-all duration-200 shadow-sm',
          isOpen && 'border-orange-500 ring-2 ring-orange-100'
        )}
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl">{selectedLang.flag}</span>
          <div className="text-left">
            <div className="font-semibold text-gray-900">{selectedLang.name}</div>
            <div className="text-xs text-gray-500">{selectedLang.nameLocal}</div>
          </div>
        </div>
        <ChevronDown className={cn(
          'w-5 h-5 text-gray-400 transition-transform duration-200',
          isOpen && 'rotate-180'
        )} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="py-2">
            <div className="px-4 py-2 text-xs font-medium text-gray-400 uppercase tracking-wider flex items-center gap-2">
              <Globe className="w-3 h-3" />
              选择语言
            </div>
            {languages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => handleSelect(lang.code)}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-3',
                  'hover:bg-orange-50 transition-colors duration-150',
                  value === lang.code && 'bg-orange-50'
                )}
              >
                <span className="text-2xl">{lang.flag}</span>
                <div className="flex-1 text-left">
                  <div className={cn(
                    'font-medium',
                    value === lang.code ? 'text-orange-700' : 'text-gray-900'
                  )}>
                    {lang.name}
                  </div>
                  <div className="text-xs text-gray-500">{lang.nameLocal}</div>
                </div>
                {value === lang.code && (
                  <div className="w-2 h-2 rounded-full bg-orange-500" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
