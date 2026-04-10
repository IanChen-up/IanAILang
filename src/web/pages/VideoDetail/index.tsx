import { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Clock, Tag, BookmarkPlus, Loader2, X, Edit2, Check, Download, Play, CheckCircle2, MessageCircle, Send, Plus, Trash2, Database } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { videoApi, vocabApi, qaApi, statsApi } from '../../lib/api';
import { useLanguage } from '../../contexts/LanguageContext';

import { Mermaid } from '../../components/Mermaid';

export default function VideoDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { t, lang } = useLanguage();
  const [activeTab, setActiveTab] = useState<'reading' | 'notes'>(
    (searchParams.get('tab') as any) || 'reading'
  );
  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Reading Modes
  const [readingMode, setReadingMode] = useState<'skim' | 'intensive' | 'review'>(
    (searchParams.get('tab') === 'review') ? 'review' : 'intensive'
  );
  const [isBilingual, setIsBilingual] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [timerActive, setTimerActive] = useState(false);
  
  // Chat
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMsgs, setChatMsgs] = useState<{role: 'user'|'ai', content: string}[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  // Inline Dictionary
  const [selectedText, setSelectedText] = useState('');
  const [quickTrans, setQuickTrans] = useState('');
  const [transLoading, setTransLoading] = useState(false);
  
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editContent, setEditContent] = useState('');

  // Custom Notes
  const [editingNoteIndex, setEditingNoteIndex] = useState<number | null>(null);
  const [editNoteContent, setEditNoteContent] = useState('');
  const [newNote, setNewNote] = useState('');
  const [customTagInput, setCustomTagInput] = useState('');
  
  const getTranslatedTag = (tag: string) => {
    const map: Record<string, any> = {
      '词汇积累': { zh: '词汇积累', en: 'Vocabulary' },
      '文化背景': { zh: '文化背景', en: 'Culture' },
      '句型分析': { zh: '句型分析', en: 'Grammar' },
      'QA': { zh: 'QA', en: 'QA' },
    };
    return map[tag] ? map[tag][lang] : tag;
  };
  
  const defaultNoteTags = ['词汇积累', '文化背景', '句型分析', 'QA'];
  const [newNoteTag, setNewNoteTag] = useState(defaultNoteTags[0]);
  const [customTags, setCustomTags] = useState<string[]>([]);
  const noteTags = [...defaultNoteTags, ...customTags];

  // Handle text selection in transcript
  useEffect(() => {
    const handleSelection = () => {
      const text = window.getSelection()?.toString().trim();
      if (text && text.length > 0 && text.length < 50 && activeTab === 'reading' && readingMode === 'intensive') {
        setSelectedText(text);
        setQuickTrans('');
      }
    };
    
    document.addEventListener('mouseup', handleSelection);
    return () => document.removeEventListener('mouseup', handleSelection);
  }, [activeTab, readingMode]);

  useEffect(() => {
    if (chatOpen && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMsgs, chatOpen]);

  // Timer logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerActive && timeLeft !== null && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft(prev => prev! - 1), 1000);
    } else if (timeLeft === 0 && timerActive) {
      setTimerActive(false);
      alert(t('time_up'));
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft, t]);

  const startSkimTimer = () => {
    if (!video?.transcript || !Array.isArray(video.transcript)) return;
    const words = video.transcript.map((t: any) => t.text).join(' ').split(/\s+/).length;
    // 200 words per minute roughly
    const secs = Math.max(60, Math.floor((words / 200) * 60));
    setTimeLeft(secs);
    setTimerActive(true);
  };

  const handleSendChat = async () => {
    if (!chatInput.trim() || !video?.id) return;
    const userMsg = chatInput;
    setChatMsgs(prev => [...prev, {role: 'user', content: userMsg}]);
    setChatInput('');
    setChatLoading(true);
    try {
      const res = await qaApi.ask(video.id, userMsg);
      setChatMsgs(prev => [...prev, {role: 'ai', content: res.answer}]);
    } catch (e) {
      setChatMsgs(prev => [...prev, {role: 'ai', content: '抱歉，服务暂时不可用。'}]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleQuickTranslate = async () => {
    if (!selectedText || !video?.id) return;
    setTransLoading(true);
    try {
      const res = await qaApi.ask(video.id, `简短解释这个词/短语的意思和用法(不超过50字)："${selectedText}"`);
      setQuickTrans(res.answer);
    } catch (e) {
      setQuickTrans('查询失败');
    } finally {
      setTransLoading(false);
    }
  };

  const handleSaveVocab = (category: string) => {
    vocabApi.addVocab({
      video_id: video.id,
      word: selectedText,
      translation: quickTrans || category,
      original_sentence: `[${category}]`
    }).then(() => {
      alert(`已加入生词本 [${category}]`);
      setSelectedText('');
      setQuickTrans('');
      window.getSelection()?.removeAllRanges();
    }).catch(console.error);
  };

  const handleAddNote = async () => {
    let finalTag = newNoteTag;
    if (newNoteTag === 'custom' && customTagInput.trim()) {
      finalTag = customTagInput.trim();
      if (!customTags.includes(finalTag)) {
        setCustomTags([...customTags, finalTag]);
      }
      setNewNoteTag(finalTag);
      setCustomTagInput('');
    }

    if (!newNote.trim() || !video?.id) return;
    const currentNotes = video.sentence_patterns || [];
    const updatedNotes = [...currentNotes, {
      pattern: finalTag,
      usage: newNote.trim(),
      example: "",
      type: finalTag
    }];
    
    try {
      await videoApi.updateNotes(video.id, updatedNotes);
      setVideo({ ...video, sentence_patterns: updatedNotes });
      setNewNote('');
    } catch (e) {
      alert('保存笔记失败');
    }
  };

  const handleDeleteNote = async (index: number) => {
    if (!video?.id) return;
    const currentNotes = video.sentence_patterns || [];
    const updatedNotes = currentNotes.filter((_: any, i: number) => i !== index);
    
    try {
      await videoApi.updateNotes(video.id, updatedNotes);
      setVideo({ ...video, sentence_patterns: updatedNotes });
    } catch (e) {
      alert('删除笔记失败');
    }
  };

  const handleSaveNoteEdit = async (index: number) => {
    if (!video?.id) return;
    const updatedNotes = [...video.sentence_patterns];
    updatedNotes[index].usage = editNoteContent;
    try {
      await videoApi.updateNotes(video.id, updatedNotes);
      setVideo({ ...video, sentence_patterns: updatedNotes });
      setEditingNoteIndex(null);
    } catch(e) {
      alert("保存失败");
    }
  };

  useEffect(() => {
    if (id) {
      videoApi.getVideo(id)
        .then(data => {
          if (!data) {
            setError("未找到该记录");
          } else {
            setVideo(data);
            setError(null);
          }
          setLoading(false);
        })
        .catch(err => {
          console.error(err);
          setError("加载失败");
          setLoading(false);
        });
      
      const interval = setInterval(() => {
        videoApi.getVideo(id).then(data => {
          if (data) {
            setVideo(data);
            if (data.status === 'done' || data.status === 'failed') {
              clearInterval(interval);
            }
          }
        }).catch(err => {
          console.error("Polling error:", err);
        });
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-zinc-600 dark:text-zinc-400 space-y-4">
        <Loader2 className="animate-spin" size={32} /> 
        <div className="text-center">
          <p className="font-medium text-zinc-900 dark:text-zinc-100">{t('processing')}</p>
          {video?.status_detail && (
            <p className="text-sm text-indigo-500 mt-2 bg-indigo-50 dark:bg-indigo-900/20 px-3 py-1 rounded-full inline-block">
              {video.status_detail}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (error || !video) return (
    <div className="flex flex-col items-center justify-center h-64 text-zinc-500">
      <div className="text-4xl mb-4">📄</div>
      <div className="text-lg font-medium text-zinc-900 dark:text-zinc-100 mb-2">
        {error || '未找到该内容'}
      </div>
      <p className="text-sm text-zinc-400">该记录可能已被删除或仍在初始化中</p>
    </div>
  );

  const isProcessing = video.status === 'pending' || video.status === 'processing';
  
  if (isProcessing && !loading) {
    let progress = 10;
    if (video?.status_detail?.includes('30%')) progress = 30;
    if (video?.status_detail?.includes('70%')) progress = 70;
    if (video?.status_detail?.includes('100%')) progress = 100;
    
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-6">
        <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{t('processing')}</h3>
            <span className="text-sm font-mono text-indigo-500 font-medium">{progress}%</span>
          </div>
          
          <div className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-2.5 mb-6 overflow-hidden">
            <div 
              className="bg-indigo-500 h-2.5 rounded-full transition-all duration-500 ease-out" 
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          
          <div className="flex items-center gap-3 text-sm text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-lg border border-zinc-100 dark:border-zinc-800/50">
            <Loader2 className="animate-spin text-indigo-500" size={16} />
            <span className="flex-1 truncate">{video?.status_detail?.replace(/\s*\(\d+%\)/, '') || '正在初始化...'}</span>
          </div>
        </div>
      </div>
    );
  }

  const handleAddLine = async (index: number, position: 'before' | 'after') => {
    try {
      const insertAt = position === 'before' ? index : index + 1;
      if (isBilingual) {
        const newBilingual = [...(video.bilingual_transcript || [])];
        newBilingual.splice(insertAt, 0, { start: -1, english: "", chinese: "" });
        setVideo({ ...video, bilingual_transcript: newBilingual });
        await videoApi.updateTranscript(video.id, undefined, newBilingual);
      } else {
        const newTranscript = [...video.transcript];
        newTranscript.splice(insertAt, 0, { start: -1, text: "" });
        setVideo({ ...video, transcript: newTranscript });
        await videoApi.updateTranscript(video.id, newTranscript, undefined);
      }
    } catch(e) {
      alert("添加失败");
    }
  };

  const handleDeleteLine = async (index: number) => {
    if (!window.confirm('确定要删除此行吗？')) return;
    try {
      if (isBilingual) {
        const newBilingual = [...(video.bilingual_transcript || [])];
        newBilingual.splice(index, 1);
        setVideo({ ...video, bilingual_transcript: newBilingual });
        await videoApi.updateTranscript(video.id, undefined, newBilingual);
      } else {
        const newTranscript = [...video.transcript];
        newTranscript.splice(index, 1);
        setVideo({ ...video, transcript: newTranscript });
        await videoApi.updateTranscript(video.id, newTranscript, undefined);
      }
    } catch(e) {
      alert("删除失败");
    }
  };

  const formatDuration = (secs: number) => {
    if (secs === 0) return '文本解析';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleExportDoc = () => {
    if (!video?.transcript) return;
    const textContent = video.transcript.map((t: any) => t.text).join('\n\n');
    const blob = new Blob([textContent], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${video.title || 'Transcript'}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Determine what transcript to show
  let transcriptData = video.transcript || [];
  if (isBilingual && video.bilingual_transcript && video.bilingual_transcript.length > 0) {
    transcriptData = video.bilingual_transcript.map((item: any) => ({
      start: -1,
      text: item.english + '\n' + item.chinese
    }));
  }

  return (
    <div className="space-y-6 relative pb-24">
      {/* Header */}
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">{video.title}</h1>
        <div className="flex items-center gap-4 text-sm text-zinc-500 dark:text-zinc-400">
          <span className="flex items-center gap-1"><Clock size={16} /> {formatDuration(video.duration_seconds || 0)}</span>
          {video.topic_tags && video.topic_tags[0] && (
             <span className="flex items-center gap-1"><Tag size={16} /> {video.topic_tags[0]}</span>
          )}
        </div>
        {video.status === 'failed' && (
          <div className="text-red-500 text-sm bg-red-500/10 p-3 rounded-lg">
            解析失败或已取消 ({video.error_message || '未知错误'})
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex gap-6">
          <button
            onClick={() => setActiveTab('reading')}
            className={twMerge('pb-3 text-sm font-medium transition-colors relative', activeTab === 'reading' ? 'text-indigo-500' : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200')}
          >
            {t('tab_reading')}
            {activeTab === 'reading' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 rounded-t-full" />}
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            className={twMerge('pb-3 text-sm font-medium transition-colors relative', activeTab === 'notes' ? 'text-indigo-500' : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200')}
          >
            {t('tab_notes')}
            {activeTab === 'notes' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 rounded-t-full" />}
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="min-h-[400px] relative">
        
        {/* Inline Dictionary Popup */}
        {selectedText && activeTab === 'reading' && readingMode === 'intensive' && (
          <div className="fixed bottom-24 md:bottom-12 left-1/2 -translate-x-1/2 bg-white dark:bg-zinc-900 shadow-2xl border border-zinc-200 dark:border-zinc-700 px-4 py-3 rounded-2xl z-50 animate-in slide-in-from-bottom-4 w-11/12 max-w-md">
            <div className="flex items-start justify-between mb-2">
              <span className="text-base font-bold text-zinc-900 dark:text-zinc-100">{selectedText}</span>
              <button onClick={() => setSelectedText('')} className="text-zinc-400 hover:text-zinc-600"><X size={18} /></button>
            </div>
            
            {quickTrans ? (
              <p className="text-sm text-zinc-700 dark:text-zinc-300 mb-3 bg-zinc-50 dark:bg-zinc-800/50 p-2 rounded">{quickTrans}</p>
            ) : (
              <button 
                onClick={handleQuickTranslate}
                disabled={transLoading}
                className="mb-3 text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center"
              >
                {transLoading ? <Loader2 size={14} className="animate-spin mr-1" /> : '点击查询释义...'}
              </button>
            )}
            
            <div className="flex gap-2 border-t border-zinc-100 dark:border-zinc-800 pt-3">
              <span className="text-xs text-zinc-500 self-center mr-1">分类收藏:</span>
              <button onClick={() => handleSaveVocab(t('vocab_unknown'))} className="px-2 py-1 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-xs rounded hover:bg-red-100">{t('vocab_unknown')}</button>
              <button onClick={() => handleSaveVocab(t('vocab_important'))} className="px-2 py-1 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 text-xs rounded hover:bg-amber-100">{t('vocab_important')}</button>
              <button onClick={() => handleSaveVocab(t('vocab_writing'))} className="px-2 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-xs rounded hover:bg-emerald-100">{t('vocab_writing')}</button>
            </div>
          </div>
        )}

        {activeTab === 'reading' && (
          <div className="space-y-4">
            {/* Reading Modes Toolbar */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white dark:bg-zinc-900 p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 gap-4 shadow-sm">
              <div className="flex bg-zinc-100 dark:bg-zinc-800 p-1 rounded-md">
                <button onClick={() => setReadingMode('skim')} className={clsx("px-3 py-1.5 text-sm font-medium rounded-sm transition-colors", readingMode === 'skim' ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300')}>{t('mode_skim')}</button>
                <button onClick={() => setReadingMode('intensive')} className={clsx("px-3 py-1.5 text-sm font-medium rounded-sm transition-colors", readingMode === 'intensive' ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300')}>{t('mode_intensive')}</button>
                <button onClick={() => setReadingMode('review')} className={clsx("px-3 py-1.5 text-sm font-medium rounded-sm transition-colors", readingMode === 'review' ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300')}>{t('mode_review')}</button>
              </div>
              
              <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                {readingMode === 'skim' && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono text-zinc-600 dark:text-zinc-400">{timeLeft !== null ? formatTimer(timeLeft) : '--:--'}</span>
                    {!timerActive ? (
                      <button onClick={startSkimTimer} className="px-3 py-1 text-xs bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 rounded-full font-medium hover:bg-indigo-200">{t('start_reading')}</button>
                    ) : (
                      <button onClick={() => {setTimerActive(false); setTimeLeft(null);}} className="px-3 py-1 text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-full font-medium">{t('cancel')}</button>
                    )}
                  </div>
                )}
                
                {readingMode !== 'review' && (
                  <div className="flex items-center gap-2 text-sm">
                    <label className="flex items-center cursor-pointer gap-2">
                      <span className={!isBilingual ? 'text-indigo-600 dark:text-indigo-400 font-medium' : 'text-zinc-500'}>{t('single_lang')}</span>
                      <div className="relative">
                        <input type="checkbox" className="sr-only" checked={isBilingual} onChange={(e) => setIsBilingual(e.target.checked)} />
                        <div className={`block w-10 h-6 rounded-full transition-colors ${isBilingual ? 'bg-indigo-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}></div>
                        <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${isBilingual ? 'transform translate-x-4' : ''}`}></div>
                      </div>
                      <span className={isBilingual ? 'text-indigo-600 dark:text-indigo-400 font-medium' : 'text-zinc-500'}>{t('bi_lang')}</span>
                    </label>
                  </div>
                )}
              </div>
            </div>

            {/* Transcript View (Skim & Intensive) */}
            {readingMode !== 'review' && (
              <div className="space-y-4">
                <div className="flex justify-end mb-2">
                  <button onClick={handleExportDoc} className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg hover:bg-zinc-200 transition-colors">
                    <Download size={16} /> {t('export_doc')}
                  </button>
                </div>
                {transcriptData.map((t: any, i: number) => (
                  <div key={i} className="group relative flex gap-3 text-zinc-700 dark:text-zinc-300 leading-relaxed p-2 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 rounded-lg transition-colors">
                    <div className="flex-1">
                      {editingIndex === i ? (
                        <div className="flex flex-col gap-2">
                          <textarea 
                            className="w-full p-2 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded focus:outline-none focus:border-indigo-500 min-h-[80px] resize-y"
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            autoFocus
                          />
                          <div className="flex justify-end gap-2">
                            <button 
                              onClick={() => setEditingIndex(null)}
                              className="px-3 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded"
                            >
                              取消
                            </button>
                            <button 
                              onClick={async () => {
                                try {
                                  if (isBilingual) {
                                    const newBilingual = [...(video.bilingual_transcript || [])];
                                    // simple heuristic to split english/chinese back if edited together, 
                                    // but since it's just a display update, we update the object text 
                                    // if it's bilingual, we update the combined text for UI temporarily
                                    // For a real app, splitting them back is complex, so we just update the text in state.
                                    newBilingual[i] = { ...newBilingual[i], english: editContent, chinese: "" }; 
                                    setVideo({ ...video, bilingual_transcript: newBilingual });
                                    await videoApi.updateTranscript(video.id, undefined, newBilingual);
                                  } else {
                                    const newTranscript = [...video.transcript];
                                    newTranscript[i].text = editContent;
                                    setVideo({ ...video, transcript: newTranscript });
                                    await videoApi.updateTranscript(video.id, newTranscript, undefined);
                                  }
                                  setEditingIndex(null);
                                } catch(e) {
                                  alert("保存失败");
                                }
                              }}
                              className="px-3 py-1 text-xs font-medium bg-indigo-600 text-white rounded hover:bg-indigo-700 flex items-center gap-1"
                            >
                              <Check size={14} /> 保存
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap selection:bg-indigo-200 dark:selection:bg-indigo-900/50 relative">
                          {t.text.startsWith('[图片]') ? (
                            <div className="my-3 p-3 bg-zinc-100 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-700/50 flex items-start gap-3">
                              <span className="text-xl">🖼️</span>
                              <span className="text-sm text-zinc-600 dark:text-zinc-400 italic">{t.text.replace('[图片]', '').trim()}</span>
                            </div>
                          ) : (
                            <p>{t.text}</p>
                          )}
                          
                          {readingMode !== 'skim' && (
                            <div className="opacity-0 group-hover:opacity-100 transition-all absolute -right-2 -top-2 flex items-center gap-1 bg-white/90 dark:bg-zinc-900/90 shadow-sm border border-zinc-200 dark:border-zinc-800 rounded-md p-1 z-10">
                              <button 
                                onClick={() => handleAddLine(i, 'before')}
                                className="p-1.5 text-zinc-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded transition-colors"
                                title="在上方插入新行"
                              >
                                <Plus size={14} className="rotate-180" />
                              </button>
                              <button 
                                onClick={() => {
                                  setEditingIndex(i);
                                  setEditContent(t.text);
                                }}
                                className="p-1.5 text-zinc-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded transition-colors"
                                title={isBilingual ? "编辑段落 (第一行英文，第二行中文)" : "编辑段落"}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button 
                                onClick={() => handleAddLine(i, 'after')}
                                className="p-1.5 text-zinc-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded transition-colors"
                                title="在下方插入新行"
                              >
                                <Plus size={14} />
                              </button>
                              <button 
                                onClick={() => handleDeleteLine(i)}
                                className="p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                title="删除此行"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Review Mode */}
            {readingMode === 'review' && (
              <div className="space-y-8 animate-in fade-in">
                <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
                  <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-4 flex items-center gap-2">
                    <CheckCircle2 className="text-green-500" />
                    全文总结摘要
                  </h3>
                  <div className="prose prose-invert max-w-none text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                    {video.summary || '暂无摘要'}
                  </div>
                </div>

                <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
                  <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-4 flex items-center gap-2">
                    <Edit2 className="text-indigo-500" />
                    思维导图结构
                  </h3>
                  <div className="bg-zinc-50 dark:bg-[#0a0a0a] p-4 rounded-lg overflow-x-auto w-full">
                    {video.mindmap_mermaid ? (
                      <Mermaid chart={video.mindmap_mermaid} />
                    ) : (
                      <span className="text-sm text-zinc-500">暂无思维导图数据</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Study Notes Tab */}
        {activeTab === 'notes' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg text-zinc-900 dark:text-zinc-100">自定义笔记库</h3>
            </div>
            
            {/* Add Note Section */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded-xl shadow-sm">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex gap-2 w-full sm:w-auto">
                  <select 
                    value={newNoteTag}
                    onChange={(e) => setNewNoteTag(e.target.value)}
                    className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm rounded-lg px-3 py-2 text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    {noteTags.map(tag => (
                      <option key={tag} value={tag}>{getTranslatedTag(tag)}</option>
                    ))}
                    <option value="custom">+ {lang === 'en' ? 'Custom' : '自定义标签'}</option>
                  </select>
                  {newNoteTag === 'custom' && (
                    <input 
                      type="text" 
                      placeholder="输入标签名..."
                      value={customTagInput}
                      onChange={(e) => setCustomTagInput(e.target.value)}
                      className="w-24 sm:w-32 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm rounded-lg px-3 py-2 text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  )}
                </div>
                <div className="flex-1 flex gap-2">
                  <input 
                    type="text" 
                    placeholder="输入笔记内容，如：这个单词在此处的意思是..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-4 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                  <button 
                    onClick={() => {
                      if (newNoteTag === 'custom' && customTagInput.trim()) {
                        if (!customTags.includes(customTagInput.trim())) {
                          setCustomTags([...customTags, customTagInput.trim()]);
                        }
                        setNewNoteTag(customTagInput.trim());
                        setCustomTagInput('');
                      }
                      handleAddNote();
                    }}
                    disabled={!newNote.trim()}
                    className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg flex items-center justify-center transition-colors"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>
            </div>

            {/* Notes List */}
            <div className="grid gap-6">
              {video.sentence_patterns && video.sentence_patterns.length > 0 ? video.sentence_patterns.map((p: any, i: number) => {
                const isQA = p.pattern?.startsWith('QA:');
                const tagLabel = isQA ? 'QA问答' : (p.type || p.pattern);
                
                return (
                  <div key={i} className="group p-6 bg-[#fdfdfa] dark:bg-[#1a1a18] rounded-xl border border-[#e5e5dd] dark:border-[#2a2a28] shadow-sm relative overflow-hidden transition-all hover:shadow-md">
                    {/* Notebook style ruled lines background */}
                    <div className="absolute inset-0 pointer-events-none opacity-50 dark:opacity-10" style={{
                      backgroundImage: 'linear-gradient(transparent 95%, #cbd5e1 95%, #cbd5e1 100%)',
                      backgroundSize: '100% 28px'
                    }}></div>
                    
                    <div className="relative z-10">
                      <div className="flex items-start justify-between mb-4 pr-16">
                        <span className={clsx(
                          "text-xs px-2 py-1 rounded-md font-medium tracking-wide",
                          isQA ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" :
                          tagLabel === '词汇积累' ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                          tagLabel === '文化背景' ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
                          "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400"
                        )}>
                          {getTranslatedTag(tagLabel)}
                        </span>
                      </div>
                      
                      {editingNoteIndex === i ? (
                        <div className="space-y-3 bg-white dark:bg-zinc-950 p-3 rounded-lg border border-indigo-200 dark:border-indigo-900 shadow-sm">
                          <textarea 
                            value={editNoteContent}
                            onChange={(e) => setEditNoteContent(e.target.value)}
                            className="w-full bg-transparent border-none focus:ring-0 resize-y min-h-[80px] text-zinc-800 dark:text-zinc-200"
                            autoFocus
                          />
                          <div className="flex justify-end gap-2">
                            <button onClick={() => setEditingNoteIndex(null)} className="px-3 py-1.5 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded">取消</button>
                            <button onClick={() => handleSaveNoteEdit(i)} className="px-3 py-1.5 text-xs bg-indigo-600 text-white rounded hover:bg-indigo-700 flex items-center gap-1"><Check size={14}/> 保存</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {isQA ? (
                            <div className="space-y-4">
                              <div className="text-[15px] font-semibold text-zinc-800 dark:text-zinc-200 leading-relaxed">Q：{p.example}</div>
                              <div className="text-[15px] text-zinc-700 dark:text-zinc-300 leading-relaxed pl-4 border-l-4 border-indigo-200 dark:border-indigo-900/50">A：{p.usage}</div>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              <p className="text-[15px] text-zinc-800 dark:text-zinc-200 leading-relaxed font-medium">{p.usage}</p>
                              {p.example && (
                                <div className="pl-4 border-l-4 border-amber-200 dark:border-amber-900/50 text-[14px] text-zinc-600 dark:text-zinc-400 italic">
                                  <span className="font-medium mr-1 text-zinc-500">Source:</span>
                                  {p.example}
                                </div>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                    
                    <div className="absolute top-4 right-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                      <button 
                        onClick={() => {
                          setEditingNoteIndex(i);
                          setEditNoteContent(p.usage);
                        }}
                        className="p-2 text-zinc-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-full bg-white dark:bg-zinc-800 shadow-sm border border-zinc-100 dark:border-zinc-700 transition-all"
                        title="编辑笔记"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button 
                        onClick={() => handleDeleteNote(i)}
                        className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full bg-white dark:bg-zinc-800 shadow-sm border border-zinc-100 dark:border-zinc-700 transition-all"
                        title="删除笔记"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              }) : (
                <div className="text-center py-12 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">
                  <p className="text-zinc-500 dark:text-zinc-400 text-sm">还没有任何笔记，快来添加第一条吧！<br/>（在阅读中提问的QA记录也会自动保存到这里）</p>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Floating Chat Box (Only in intensive/review mode) */}
      {activeTab === 'reading' && readingMode !== 'skim' && (
        <div className={clsx(
          "fixed bottom-0 right-0 w-full md:w-[400px] bg-white dark:bg-[#0a0a0a] border-l border-t border-zinc-200 dark:border-zinc-800 shadow-2xl transition-transform duration-300 z-40 rounded-tl-2xl flex flex-col",
          chatOpen ? "translate-y-0 h-[60vh] md:h-[80vh]" : "translate-y-full"
        )}>
          <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <MessageCircle size={18} className="text-indigo-500" />
              AI 学习助手
            </h3>
            <button onClick={() => setChatOpen(false)} className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 p-1">
              <X size={20} />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-zinc-50/50 dark:bg-zinc-900/20">
            {chatMsgs.length === 0 ? (
              <div className="text-center text-sm text-zinc-500 dark:text-zinc-400 mt-10">
                有什么不懂的地方？直接问我吧！
              </div>
            ) : (
              chatMsgs.map((msg, i) => (
                <div key={i} className={clsx("flex flex-col max-w-[85%]", msg.role === 'user' ? "ml-auto items-end" : "mr-auto items-start")}>
                  <div className={clsx(
                    "px-4 py-2 rounded-2xl text-sm leading-relaxed",
                    msg.role === 'user' 
                      ? "bg-indigo-600 text-white rounded-br-sm" 
                      : "bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 rounded-bl-sm shadow-sm"
                  )}>
                    {msg.content}
                  </div>
                </div>
              ))
            )}
            {chatLoading && (
              <div className="mr-auto items-start">
                <div className="px-4 py-3 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl rounded-bl-sm shadow-sm">
                  <Loader2 size={16} className="animate-spin text-zinc-500" />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-4 bg-white dark:bg-[#0a0a0a] border-t border-zinc-200 dark:border-zinc-800">
            <div className="relative flex items-center">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                placeholder="提问或输入生词..."
                className="w-full bg-zinc-100 dark:bg-zinc-900 border-none rounded-full pl-4 pr-12 py-3 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500/50"
              />
              <button 
                onClick={handleSendChat}
                disabled={!chatInput.trim() || chatLoading}
                className="absolute right-2 p-2 text-indigo-600 dark:text-indigo-400 disabled:opacity-50 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-full transition-colors"
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chat trigger button */}
      {!chatOpen && activeTab === 'reading' && readingMode !== 'skim' && (
        <button 
          onClick={() => setChatOpen(true)}
          className="fixed bottom-20 md:bottom-8 right-4 md:right-8 bg-indigo-600 hover:bg-indigo-700 text-white p-4 rounded-full shadow-lg shadow-indigo-900/20 transition-transform hover:scale-105 flex items-center justify-center z-30"
        >
          <MessageCircle size={24} />
        </button>
      )}

    </div>
  );
}
