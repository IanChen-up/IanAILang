import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Tag, Trash2, Search, Filter, Loader2, FileText, Youtube, Database } from 'lucide-react';
import { videoApi } from '../../lib/api';

export default function HistoryPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'video' | 'article'>('all');
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchVideos = () => {
    setLoading(true);
    videoApi.getVideos()
      .then(data => {
        setVideos(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('确定要删除这条记录吗？这也会删除关联的笔记。')) {
      try {
        await videoApi.deleteVideo(id);
        fetchVideos();
      } catch (err) {
        alert('删除失败');
      }
    }
  };

  const handleClearAll = async () => {
    if (confirm('确定要清空所有历史记录吗？这也会删除关联的笔记，且不可恢复。')) {
      try {
        await videoApi.clearAllVideos();
        fetchVideos();
      } catch (err) {
        alert('清空失败');
      }
    }
  };

  const formatDuration = (secs: number) => {
    if (secs === 0) return '文章';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const filteredVideos = videos.filter(v => {
    const safeTitle = v.title || '';
    const matchesSearch = safeTitle.toLowerCase().includes(search.toLowerCase()) || 
      (v.topic_tags && v.topic_tags.some((t: string) => (t || '').toLowerCase().includes(search.toLowerCase())));
    
    if (filterType === 'all') return matchesSearch;
    if (filterType === 'video') return matchesSearch && v.duration_seconds > 0;
    if (filterType === 'article') return matchesSearch && v.duration_seconds === 0;
    return matchesSearch;
  });

  return (
    <div className="space-y-6 pb-24">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">历史记录</h1>
          {videos.length > 0 && (
            <button 
              onClick={handleClearAll}
              className="text-xs px-2 py-1 bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 rounded transition-colors"
            >
              清空全部
            </button>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex bg-zinc-100 dark:bg-zinc-800 p-1 rounded-md mr-2">
            <button onClick={() => setFilterType('all')} className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors ${filterType === 'all' ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}>全部</button>
            <button onClick={() => setFilterType('video')} className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors ${filterType === 'video' ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}>视频</button>
            <button onClick={() => setFilterType('article')} className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors ${filterType === 'article' ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}>文章</button>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500/50"
              placeholder="搜索标题或标签..."
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12 text-zinc-500 dark:text-zinc-400">
          <Loader2 className="animate-spin mr-2" /> 加载中...
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-zinc-900/30 rounded-xl border border-zinc-200 dark:border-zinc-800/50 border-dashed text-zinc-500 dark:text-zinc-400">
          没有找到匹配的视频
        </div>
      ) : (
        <div className="grid gap-3">
          {filteredVideos.map((video) => (
            <div
              key={video.id}
              onClick={() => navigate(`/video/${video.id}`)}
              className="group flex flex-col sm:flex-row gap-4 p-4 bg-white dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800/50 rounded-xl hover:bg-white dark:bg-zinc-900/80 transition-colors cursor-pointer"
            >
              <div 
                className="w-full sm:w-48 aspect-video rounded-lg overflow-hidden flex-shrink-0 bg-zinc-100 dark:bg-zinc-800"
              >
                {video.thumbnail_url ? (
                  <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-400">
                    <FileText size={32} />
                  </div>
                )}
              </div>
              
              <div className="flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-start gap-2">
                    {video.duration_seconds === 0 ? (
                      <FileText className="text-blue-500 flex-shrink-0 mt-1" size={18} />
                    ) : (
                      <Youtube className="text-red-500 flex-shrink-0 mt-1" size={18} />
                    )}
                    <h3 
                      className="text-zinc-900 dark:text-zinc-100 font-medium line-clamp-2 group-hover:text-indigo-400 transition-colors"
                    >
                      {video.title}
                    </h3>
                  </div>
                  <div className="mt-1 ml-6 flex gap-2">
                    {video.status !== 'done' && (
                      <span className="text-xs text-indigo-400 inline-block bg-indigo-500/10 px-2 py-0.5 rounded">
                        处理中...
                      </span>
                    )}
                    {video.status === 'done' && (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/video/${video.id}?tab=review`);
                        }}
                        className="text-xs text-emerald-600 dark:text-emerald-400 inline-block bg-emerald-500/10 hover:bg-emerald-500/20 px-2 py-0.5 rounded transition-colors"
                      >
                        查看思维导图
                      </button>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center justify-between mt-4 sm:mt-0">
                  <div className="flex items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Clock size={14} />
                      {formatDuration(video.duration_seconds || 0)}
                    </span>
                    {video.topic_tags && video.topic_tags[0] && (
                      <span className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full text-zinc-700 dark:text-zinc-300">
                        {video.topic_tags[0]}
                      </span>
                    )}
                    <span>{new Date(video.created_at).toLocaleDateString()}</span>
                  </div>
                  
                  <button 
                    onClick={(e) => handleDelete(video.id, e)}
                    className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors opacity-0 group-hover:opacity-100"
                    title="删除"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {/* Footer Storage Hint */}
      <div className="mt-8 flex items-center justify-center gap-2 text-xs text-zinc-400 dark:text-zinc-500">
        <Database size={14} />
        <span>所有数据均存储在本地 SQLite 数据库中 (data/cat.db)。纯本地运行，保护您的隐私。</span>
      </div>
    </div>
  );
}