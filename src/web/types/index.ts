// 语言类型
export type LanguageCode = 'zh' | 'en' | 'my';

export interface Language {
  code: LanguageCode;
  name: string;
  nameLocal: string;
  flag: string;
}

// 翻译相关
export interface TranslationRequest {
  text: string;
  sourceLang: LanguageCode;
  targetLang: LanguageCode;
  model?: string;
  context?: string;
}

export interface TranslationResult {
  id: string;
  sourceText: string;
  targetText: string;
  sourceLang: LanguageCode;
  targetLang: LanguageCode;
  modelUsed: string;
  confidence: number;
  alternatives?: string[];
  timestamp: number;
  isFavorite: boolean;
}

// 救援场景
export type RescueSceneType = 'medical' | 'search' | 'supplies' | 'safety' | 'daily';

export interface RescueScene {
  id: RescueSceneType;
  name: string;
  nameMy: string;
  nameEn: string;
  icon: string;
  color: string;
  description: string;
}

export interface PhraseTemplate {
  id: string;
  category: string;
  zh: string;
  my: string;
  en: string;
  pronunciation?: string;
  context?: string;
}

// 语音相关
export interface VoiceRecording {
  id: string;
  audioBlob: Blob;
  duration: number;
  language: LanguageCode;
  timestamp: number;
}

export interface SpeechRecognitionResult {
  text: string;
  confidence: number;
  isFinal: boolean;
}

// 图片相关
export interface ImageTranslation {
  id: string;
  imageData: string;
  recognizedText: string;
  translatedText: string;
  sourceLang: LanguageCode;
  targetLang: LanguageCode;
  timestamp: number;
}

// 用户设置
export interface UserSettings {
  sourceLang: LanguageCode;
  targetLang: LanguageCode;
  autoPlay: boolean;
  speechRate: number;
  offlineMode: boolean;
  highContrast: boolean;
  largeFont: boolean;
}

// 历史记录
export interface TranslationHistory {
  id: string;
  sourceText: string;
  targetText: string;
  sourceLang: LanguageCode;
  targetLang: LanguageCode;
  timestamp: number;
  isFavorite: boolean;
  scene?: RescueSceneType;
}

// API响应
export interface TranslationAPIResponse {
  translation: string;
  confidence: number;
  model_used: string;
  alternatives?: string[];
}

export interface ErrorResponse {
  code: string;
  message: string;
  details?: string;
}
