import { useState, useEffect } from 'react';
import { vocabApi } from '../../lib/api';
import { Search, Loader2, BrainCircuit, ArrowRight, Check, X, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function VocabularyPage() {
  const [vocab, setVocab] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Quiz State
  const [quizMode, setQuizMode] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  const fetchVocab = () => {
    setLoading(true);
    vocabApi.getVocab()
      .then(data => {
        setVocab(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchVocab();
  }, []);

  const handleClearAll = async () => {
    if (confirm('确定要清空生词本吗？此操作不可恢复。')) {
      try {
        await vocabApi.clearAllVocab();
        fetchVocab();
      } catch (err) {
        alert('清空失败');
      }
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('确定删除此生词/笔记？')) {
      try {
        await vocabApi.deleteVocab(id);
        fetchVocab();
      } catch (err) {
        alert('删除失败');
      }
    }
  };

  const filtered = vocab.filter(v => 
    v.word.toLowerCase().includes(search.toLowerCase()) ||
    (v.translation && v.translation.includes(search))
  );

  const startQuiz = () => {
    if (filtered.length === 0) return;
    // Shuffle filtered words for quiz
    const shuffled = [...filtered].sort(() => 0.5 - Math.random());
    setVocab(shuffled);
    setQuizMode(true);
    setQuizIndex(0);
    setShowAnswer(false);
  };

  if (quizMode) {
    const currentWord = vocab[quizIndex];
    return (
      <div className="space-y-6 pb-24 max-w-2xl mx-auto mt-10 animate-in fade-in">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <BrainCircuit className="text-indigo-500" />
            单词抽测 ({quizIndex + 1}/{vocab.length})
          </h2>
          <button 
            onClick={() => setQuizMode(false)}
            className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          >
            退出测验
          </button>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 text-center shadow-sm min-h-[300px] flex flex-col justify-center relative">
          <h1 className="text-4xl md:text-5xl font-bold text-zinc-900 dark:text-zinc-100 mb-6">
            {currentWord.word}
          </h1>
          
          {showAnswer ? (
            <div className="space-y-6 animate-in fade-in zoom-in-95">
              <div className="p-4 bg-zinc-50 dark:bg-[#0a0a0a] rounded-xl inline-block mx-auto min-w-[80%]">
                <p className="text-lg text-indigo-600 dark:text-indigo-400 font-medium mb-2">{currentWord.translation}</p>
                {currentWord.original_sentence && (
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 italic">"{currentWord.original_sentence}"</p>
                )}
              </div>
              
              <div className="flex justify-center gap-4 pt-4">
                <button 
                  onClick={() => {
                    if (quizIndex < vocab.length - 1) {
                      setQuizIndex(quizIndex + 1);
                      setShowAnswer(false);
                    } else {
                      setQuizMode(false);
                      alert("测验完成！");
                    }
                  }}
                  className="px-6 py-2.5 bg-green-500 hover:bg-green-600 text-white font-medium rounded-full flex items-center gap-2 transition-transform hover:scale-105"
                >
                  <Check size={18} /> 记住了
                </button>
                <button 
                  onClick={() => {
                    if (quizIndex < vocab.length - 1) {
                      setQuizIndex(quizIndex + 1);
                      setShowAnswer(false);
                    } else {
                      setQuizMode(false);
                      alert("测验完成！");
                    }
                  }}
                  className="px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white font-medium rounded-full flex items-center gap-2 transition-transform hover:scale-105"
                >
                  <X size={18} /> 没记住
                </button>
              </div>
              
              {currentWord.video_id && (
                <div className="pt-6">
                  <Link 
                    to={`/video/${currentWord.video_id}`}
                    className="text-sm text-zinc-500 hover:text-indigo-500 flex items-center justify-center gap-1 transition-colors"
                  >
                    回溯到出处文章/笔记复习 <ArrowRight size={14} />
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <button 
              onClick={() => setShowAnswer(true)}
              className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-full mx-auto shadow-lg shadow-indigo-500/20 transition-transform hover:scale-105"
            >
              显示答案
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">生词与笔记库</h1>
          {vocab.length > 0 && (
            <button 
              onClick={handleClearAll}
              className="text-xs px-2 py-1 bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 rounded transition-colors"
            >
              清空全部
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={startQuiz}
            disabled={filtered.length === 0}
            className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-sm font-medium rounded-lg disabled:opacity-50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
          >
            <BrainCircuit size={16} /> 开始抽测
          </button>
        </div>
      </div>

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 pr-4 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500/50 w-full"
          placeholder="搜索单词、分类或释义..."
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12 text-zinc-500 dark:text-zinc-400">
          <Loader2 className="animate-spin mr-2" /> 加载中...
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-zinc-900/30 rounded-xl border border-zinc-200 dark:border-zinc-800/50 border-dashed text-zinc-500 dark:text-zinc-400">
          生词库空空如也，去精读文章并添加生词吧！
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((item) => (
            <div key={item.id} className="group p-4 bg-white dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/50 rounded-xl hover:bg-white dark:bg-zinc-900/80 transition-colors relative">
              <div className="flex justify-between items-start mb-2 pr-6">
                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{item.word}</h3>
                {item.video_id && (
                  <Link to={`/video/${item.video_id}`} className="text-xs text-indigo-500 hover:text-indigo-600 flex items-center gap-1 bg-indigo-50 dark:bg-indigo-900/20 px-2 py-1 rounded">
                    去原文复习 <ArrowRight size={12} />
                  </Link>
                )}
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3">{item.translation || '暂无释义'}</p>
              {item.original_sentence && (
                <div className="text-sm text-zinc-700 dark:text-zinc-300 italic border-l-2 border-zinc-300 dark:border-zinc-700 pl-3 bg-zinc-50 dark:bg-[#0a0a0a] p-2 rounded">
                  {item.original_sentence}
                </div>
              )}
              <button 
                onClick={() => handleDelete(item.id)}
                className="absolute top-4 right-4 p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded opacity-0 group-hover:opacity-100 transition-all"
                title="删除"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}