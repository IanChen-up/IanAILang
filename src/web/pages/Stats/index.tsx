import { useState, useEffect } from 'react';
import { statsApi } from '../../lib/api';
import { BarChart2, BookOpen, Clock, Youtube, Loader2, TrendingUp } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function StatsPage() {
  const [stats, setStats] = useState({
    videos_completed: 0,
    total_video_minutes: 0,
    learning_minutes: 0,
    vocabulary_saved: 0,
    trend: [] as {date: string, videos: number, words: number}[]
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    statsApi.getStats()
      .then(data => {
        setStats(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-12 text-zinc-500 dark:text-zinc-400">
        <Loader2 className="animate-spin mr-2" /> 加载中...
      </div>
    );
  }

  const cards = [
    { label: '已学习内容', value: stats.videos_completed, icon: Youtube, color: 'text-red-400', bg: 'bg-red-500/10' },
    { label: '专注时长 (分钟)', value: stats.learning_minutes, icon: Clock, color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
    { label: '媒体总时长 (分钟)', value: stats.total_video_minutes, icon: Clock, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: '收藏生词', value: stats.vocabulary_saved, icon: BookOpen, color: 'text-green-400', bg: 'bg-green-500/10' },
  ];

  // Calculate max values for chart scaling
  const maxWords = Math.max(...(stats.trend?.map(t => t.words) || [0]), 10);
  const maxVideos = Math.max(...(stats.trend?.map(t => t.videos) || [0]), 5);

  return (
    <div className="space-y-6 pb-24">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">学习统计</h1>
      
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className="p-6 bg-white dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/50 rounded-xl flex items-center gap-4">
              <div className={`p-4 rounded-full ${card.bg} ${card.color}`}>
                <Icon size={24} />
              </div>
              <div>
                <p className="text-zinc-600 dark:text-zinc-400 text-sm">{card.label}</p>
                <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{card.value}</p>
              </div>
            </div>
          );
        })}
      </div>
      
      {stats.trend && stats.trend.length > 0 && (
        <div className="p-6 bg-white dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/50 rounded-xl space-y-6">
          <div className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100 font-semibold">
            <TrendingUp size={20} className="text-indigo-500" />
            <h3>近7日学习趋势</h3>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            {/* Words Chart (Line Chart) */}
            <div className="space-y-4 h-64">
              <h4 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 text-center">每日新增生词数</h4>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#52525b" opacity={0.2} vertical={false} />
                  <XAxis dataKey="date" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fff' }}
                    itemStyle={{ color: '#4ade80' }}
                  />
                  <Line type="monotone" dataKey="words" name="生词数" stroke="#4ade80" strokeWidth={3} dot={{ r: 4, fill: '#4ade80', strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Videos/Articles Chart (Bar Chart) */}
            <div className="space-y-4 h-64">
              <h4 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 text-center">每日完成内容数</h4>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#52525b" opacity={0.2} vertical={false} />
                  <XAxis dataKey="date" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fff' }}
                    itemStyle={{ color: '#818cf8' }}
                    cursor={{ fill: '#3f3f46', opacity: 0.2 }}
                  />
                  <Bar dataKey="videos" name="完成篇数" fill="#818cf8" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}