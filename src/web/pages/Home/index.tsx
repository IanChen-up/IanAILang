import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Youtube, ArrowRight, Clock, Tag, Sparkles, X, Calculator, Loader2, ChevronDown, Cpu } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { videoApi, settingsApi } from '../../lib/api';

export default function HomePage() {
  const { t } = useLanguage();
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [recentVideos, setRecentVideos] = useState<any[]>([]);
  const [apiConfigs, setApiConfigs] = useState<any[]>([]);
  const [currentApiId, setCurrentApiId] = useState('deepseek');
  const navigate = useNavigate();
  
  const [showCostModal, setShowCostModal] = useState(false);
  const [costData, setCostData] = useState<any>(null);
  const [isEstimating, setIsEstimating] = useState(false);

  useEffect(() => {
    videoApi.getVideos()
      .then(data => setRecentVideos(data.slice(0, 5)))
      .catch(console.error);
      
    settingsApi.getSettings().then(data => {
      setApiConfigs(data.apiConfigs || []);
      setCurrentApiId(data.currentApiId || 'deepseek');
    }).catch(console.error);
  }, []);

  const handleApiSelect = async (id: string) => {
    setCurrentApiId(id);
    try {
      const data = await settingsApi.getSettings();
      await settingsApi.updateSettings({ ...data, currentApiId: id });
      window.dispatchEvent(new Event('settingsUpdated'));
    } catch(e) {
      console.error(e);
    }
  };

  const handleEstimate = async () => {
    if (!url) return;
    setIsEstimating(true);
    try {
      const data = await videoApi.estimateCost(url);
      setCostData(data);
      setShowCostModal(true);
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.detail || '无法获取媒体信息，请检查链接');
    } finally {
      setIsEstimating(false);
    }
  };

  const handleProcess = async () => {
    if (!url) return;
    setShowCostModal(false);
    setIsLoading(true);
    try {
      const res = await videoApi.startProcessing(url);
      navigate(`/video/${res.id}`);
    } catch (error) {
      console.error(error);
      alert('Failed to process url');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-12 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Hero Section */}
      <div className="text-center space-y-6 pt-16 pb-8">
        <div className="inline-flex items-center justify-center space-x-2 bg-zinc-100 dark:bg-zinc-800/50 text-zinc-900 dark:text-zinc-300 px-3 py-1 rounded-full text-xs font-medium mb-4 border border-zinc-200 dark:border-zinc-700/50">
          <Sparkles size={14} className="text-indigo-500" />
          <span>{t('hero_tag')}</span>
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-zinc-900 dark:text-white">
          沉浸式 <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-purple-600">外刊与视频</span> 解析体验
        </h1>
        <p className="text-zinc-500 dark:text-zinc-400 text-base md:text-lg max-w-xl mx-auto">
          粘贴任意 YouTube、播客或外刊长文链接，自动提取生词与核心句型。
        </p>
        
        {/* Simple Guide */}
        <div className="flex flex-wrap justify-center gap-4 text-sm text-zinc-500 dark:text-zinc-400 mt-6">
          <span className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800/50 px-3 py-1.5 rounded-lg">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">1</span> 粘贴链接
          </span>
          <ArrowRight className="w-4 h-4 self-center opacity-40" />
          <span className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800/50 px-3 py-1.5 rounded-lg">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">2</span> AI 解析内容
          </span>
          <ArrowRight className="w-4 h-4 self-center opacity-40" />
          <span className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800/50 px-3 py-1.5 rounded-lg">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">3</span> 提问与查词
          </span>
        </div>
        
        <div className="max-w-2xl mx-auto mt-8 flex flex-col sm:flex-row gap-3 px-4">
          <div className="relative flex-1 group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none gap-2">
              <Youtube className="h-5 w-5 text-zinc-400 group-focus-within:text-indigo-500 transition-colors" />
            </div>
            <input
              type="text"
              className="block w-full pl-11 pr-32 py-3.5 bg-white dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80 rounded-xl text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm"
              placeholder="https://www.youtube.com/... 或 https://medium.com/..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleEstimate()}
            />
            
            {/* API Selector */}
            <div className="absolute inset-y-0 right-2 flex items-center">
              <div className="relative group/select">
                <button className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors">
                  <Cpu size={14} className="text-indigo-500" />
                  <span className="max-w-[60px] truncate">
                    {apiConfigs.find(c => c.id === currentApiId)?.name || '未配置API'}
                  </span>
                  <ChevronDown size={14} className="opacity-50" />
                </button>
                
                {apiConfigs.length > 0 && (
                  <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl opacity-0 invisible group-hover/select:opacity-100 group-hover/select:visible transition-all z-50 overflow-hidden">
                    <div className="py-1">
                      {apiConfigs.map(cfg => (
                        <button
                          key={cfg.id}
                          onClick={() => handleApiSelect(cfg.id)}
                          className="w-full text-left px-4 py-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center justify-between"
                        >
                          <span className={currentApiId === cfg.id ? 'text-indigo-600 dark:text-indigo-400 font-medium' : 'text-zinc-700 dark:text-zinc-300'}>
                            {cfg.name}
                          </span>
                          {currentApiId === cfg.id && <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>}
                        </button>
                      ))}
                    </div>
                    <div className="border-t border-zinc-200 dark:border-zinc-800 p-2">
                      <button onClick={() => navigate('/settings')} className="w-full text-center text-xs text-zinc-500 hover:text-indigo-500 py-1">
                        管理 API 厂商...
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={handleEstimate}
            disabled={!url || isLoading || isEstimating}
            className="flex items-center justify-center gap-2 px-8 py-3.5 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-medium transition-all shadow-sm active:scale-[0.98]"
          >
            {isEstimating ? <Loader2 className="animate-spin" size={18} /> : (isLoading ? '解析中...' : t('start_process'))}
            {!isLoading && !isEstimating && <ArrowRight size={18} />}
          </button>
        </div>
      </div>

      {/* Cost Estimation Modal */}
      {showCostModal && costData && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Calculator size={18} />
                解析成本预估
              </h2>
              <button onClick={() => setShowCostModal(false)} className="p-1 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">媒体标题</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 line-clamp-2">{costData.title}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-xl">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">媒体时长</p>
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {costData.duration > 0 ? `${Math.floor(costData.duration / 60)}分${costData.duration % 60}秒` : '纯文本'}
                  </p>
                </div>
                <div className="bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-xl">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">预估 Token</p>
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">~{costData.estimated_tokens}</p>
                </div>
              </div>
              
              <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 mt-2">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">大模型分析费用</span>
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">${costData.cost_llm.toFixed(4)}</span>
                </div>
                {costData.source_type !== 'text' && costData.cost_stt > 0 && (
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-zinc-600 dark:text-zinc-400">语音转录费用 (STT)</span>
                    <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">${costData.cost_stt.toFixed(4)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-2 mt-2 border-t border-zinc-200 dark:border-zinc-800 border-dashed">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">总计预估</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 text-lg">${costData.total_cost.toFixed(4)}</span>
                </div>
              </div>
              
              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setShowCostModal(false)}
                  className="flex-1 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 rounded-lg font-medium transition-colors"
                >
                  取消
                </button>
                <button 
                  onClick={handleProcess}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
                >
                  确认并处理
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Videos */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">{t('recent')}</h2>
          {recentVideos.length > 0 && (
            <button onClick={() => navigate('/history')} className="text-sm text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium">
              {t('view_all')}
            </button>
          )}
        </div>
        
        {recentVideos.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2">
            {recentVideos.map((video) => (
              <div
                key={video.id}
                onClick={() => navigate(`/video/${video.id}`)}
                className="group flex gap-4 p-3 bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/60 rounded-2xl hover:border-indigo-500/30 dark:hover:border-indigo-500/30 hover:shadow-md dark:hover:shadow-none transition-all cursor-pointer"
              >
                <div className="w-32 sm:w-40 aspect-video rounded-lg overflow-hidden flex-shrink-0 bg-zinc-100 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-800">
                  {video.thumbnail_url ? (
                    <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-400 dark:text-zinc-600">
                      <Youtube size={24} />
                    </div>
                  )}
                </div>
                <div className="flex flex-col justify-between py-1 flex-1 min-w-0">
                  <h3 className="text-zinc-900 dark:text-zinc-100 font-medium text-sm sm:text-base line-clamp-2 leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {video.title}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 mt-2">
                    {video.duration_seconds > 0 && (
                      <span className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/50 px-1.5 py-0.5 rounded-md">
                        <Clock size={12} />
                        {Math.floor(video.duration_seconds / 60)}:{(video.duration_seconds % 60).toString().padStart(2, '0')}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Tag size={12} />
                      {video.status === 'done' ? '已完成' : video.status === 'processing' ? '处理中' : '等待中'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-zinc-900/20 rounded-2xl border border-zinc-200 dark:border-zinc-800/50 border-dashed">
            <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-800/50 rounded-full flex items-center justify-center mb-4 text-zinc-400">
              <Youtube size={24} />
            </div>
            <p className="text-zinc-900 dark:text-zinc-300 font-medium mb-1">{t('no_videos')}</p>
            <p className="text-zinc-500 dark:text-zinc-500 text-sm text-center max-w-sm">
              {t('no_videos_desc')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}