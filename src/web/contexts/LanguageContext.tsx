import React, { createContext, useContext, useState, useEffect } from 'react';

type Language = 'zh' | 'en';

interface Translations {
  [key: string]: {
    [key: string]: string;
  };
}

export const translations: Translations = {
  zh: {
    app_title: 'IanAILang',
    home: '首页',
    history: '历史',
    vocab: '生词本',
    stats: '统计',
    settings: '设置',
    processing: '处理中...',
    hero_title_1: '沉浸式',
    hero_title_2: '外语解析',
    hero_title_3: '体验',
    hero_subtitle: '粘贴任意 YouTube、播客或外刊长文链接，自动提取生词、摘要与核心句型。',
    hero_tag: '基于 AI 的多模态语言学习',
    start_process: '开始处理',
    recent: '最近处理',
    view_all: '查看全部',
    no_videos: '暂无记录',
    no_videos_desc: '在上方粘贴您的第一个链接，开启高效学习之旅',
    tab_reading: '阅读',
    tab_notes: '学习笔记',
    tab_mindmap: '思维导图',
    mode_skim: '粗读 (计时)',
    mode_intensive: '精读',
    mode_review: '复盘',
    single_lang: '单语模式',
    bi_lang: '双语模式',
    start_reading: '开始阅读',
    finish_reading: '完成阅读',
    time_up: '时间到！',
    save: '保存',
    cancel: '取消',
    export_doc: '导出为 Doc',
    vocab_unknown: '不会',
    vocab_important: '重要',
    vocab_writing: '用于写作',
    add_to_notes: '加入笔记',
    search: '搜索...',
    api_config: 'API 配置',
    save_config: '保存配置',
    user_profile: '我的英语档案',
    level: '当前水平',
    goals: '学习目标',
    local_portfolio: 'Local Portfolio',
    local_user: 'Local User',
  },
  en: {
    app_title: 'IanAILang',
    home: 'Home',
    history: 'History',
    vocab: 'Vocabulary',
    stats: 'Stats',
    settings: 'Settings',
    processing: 'Processing...',
    hero_title_1: 'Immersive',
    hero_title_2: 'Language Parsing',
    hero_title_3: 'Experience',
    hero_subtitle: 'Paste any YouTube, podcast, or article link to automatically extract vocabulary, summaries, and core patterns.',
    hero_tag: 'AI-driven Multimodal Language Learning',
    start_process: 'Process',
    recent: 'Recent',
    view_all: 'View All',
    no_videos: 'No Records',
    no_videos_desc: 'Paste your first link above to start an efficient learning journey',
    tab_reading: 'Reading',
    tab_notes: 'Study Notes',
    tab_mindmap: 'Mind Map',
    mode_skim: 'Skim (Timer)',
    mode_intensive: 'Intensive',
    mode_review: 'Review',
    single_lang: 'Single Lang',
    bi_lang: 'Bilingual',
    start_reading: 'Start Reading',
    finish_reading: 'Finish Reading',
    time_up: 'Time is up!',
    save: 'Save',
    cancel: 'Cancel',
    export_doc: 'Export to Doc',
    vocab_unknown: 'Unknown',
    vocab_important: 'Important',
    vocab_writing: 'For Writing',
    add_to_notes: 'Add to Notes',
    search: 'Search...',
    api_config: 'API Configuration',
    save_config: 'Save Config',
    user_profile: 'My English Profile',
    level: 'Current Level',
    goals: 'Learning Goals',
    local_portfolio: 'Local Portfolio',
    local_user: 'Local User',
  }
};

interface LanguageContextType {
  lang: Language;
  t: (key: string) => string;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'zh',
  t: (key) => key,
  toggleLang: () => {},
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Language>('zh');

  useEffect(() => {
    const saved = localStorage.getItem('ian_lang') as Language;
    if (saved && (saved === 'zh' || saved === 'en')) {
      setLang(saved);
    }
  }, []);

  const toggleLang = () => {
    const next = lang === 'zh' ? 'en' : 'zh';
    setLang(next);
    localStorage.setItem('ian_lang', next);
  };

  const t = (key: string) => {
    return translations[lang][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, t, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
