import { useState, useEffect } from 'react';
import { Eye, EyeOff, Save, CheckCircle2, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { settingsApi } from '../../lib/api';

export default function SettingsPage() {
  const [showKey, setShowKey] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [settings, setSettings] = useState({
    username: '本地极客',
    avatarUrl: '',
    apiConfigs: [] as any[],
    currentApiId: 'deepseek',
    sttProvider: 'whisper_api',
    maxDuration: 30,
    level: '熟练',
    weaknesses: ['词汇量'],
    goals: ['地道口语表达', '学术/专业词汇'],
    customPrompt: '',
  });

  useEffect(() => {
    settingsApi.getSettings().then(data => {
      setSettings(prev => ({
        ...prev,
        ...data
      }));
    }).catch(console.error);
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = { ...settings };
      await settingsApi.updateSettings(payload);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
      // Dispatch an event to update Sidebar
      window.dispatchEvent(new Event('settingsUpdated'));
    } catch (e) {
      alert('保存失败');
    } finally {
      setIsSaving(false);
    }
  };

  const addApiConfig = () => {
    const newId = `api_${Date.now()}`;
    setSettings(prev => ({
      ...prev,
      apiConfigs: [...prev.apiConfigs, { id: newId, name: 'New API', apiKey: '', baseUrl: '' }]
    }));
  };

  const removeApiConfig = (id: string) => {
    setSettings(prev => ({
      ...prev,
      apiConfigs: prev.apiConfigs.filter(cfg => cfg.id !== id),
      currentApiId: prev.currentApiId === id && prev.apiConfigs.length > 1 
        ? prev.apiConfigs.filter(cfg => cfg.id !== id)[0].id 
        : prev.currentApiId
    }));
  };

  const updateApiConfig = (id: string, field: string, value: string) => {
    setSettings(prev => ({
      ...prev,
      apiConfigs: prev.apiConfigs.map(cfg => cfg.id === id ? { ...cfg, [field]: value } : cfg)
    }));
  };

  const handleApiSelection = (id: string) => {
    setSettings(prev => ({
      ...prev,
      currentApiId: id
    }));
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("头像图片不能超过 2MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettings({ ...settings, avatarUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-8 pb-24">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">设置</h1>
        <button
          onClick={handleSave}
          className="flex items-center gap-2 px-4 py-2 bg-zinc-100 text-zinc-900 rounded-lg font-medium hover:bg-white transition-colors"
        >
          {isSaved ? <CheckCircle2 size={18} /> : <Save size={18} />}
          {isSaved ? '已保存' : '保存更改'}
        </button>
      </div>

      {/* Identity Configuration */}
      <section className="space-y-4">
        <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-100 border-b border-zinc-200 dark:border-zinc-800 pb-2">身份信息</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">昵称</label>
            <input
              type="text"
              value={settings.username}
              onChange={(e) => setSettings({ ...settings, username: e.target.value })}
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-indigo-500/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">自定义头像 (本地上传)</label>
            <div className="flex items-center gap-4">
              {settings.avatarUrl ? (
                <img src={settings.avatarUrl} alt="Avatar" className="w-10 h-10 rounded-full object-cover border border-zinc-200 dark:border-zinc-700" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400">
                  <UserIcon size={20} />
                </div>
              )}
              <div className="flex-1">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="w-full text-sm text-zinc-500 dark:text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-indigo-900/30 dark:file:text-indigo-400"
                />
                <p className="text-xs text-zinc-500 mt-1">支持 JPG, PNG，最大 2MB</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* API Configuration */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
          <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-100">API 管理 (多模型支持)</h2>
          <button onClick={addApiConfig} className="text-sm flex items-center gap-1 text-indigo-500 hover:text-indigo-600">
            <Plus size={16} /> 添加 API
          </button>
        </div>
        
        <div className="space-y-4">
          {settings.apiConfigs.length === 0 ? (
            <div className="text-sm text-zinc-500 text-center py-4 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg">
              暂无 API 配置，请添加。
            </div>
          ) : (
            <div className="grid gap-4">
              {settings.apiConfigs.map((cfg, idx) => (
                <div key={cfg.id} className={clsx("p-4 rounded-xl border relative transition-colors", settings.currentApiId === cfg.id ? "bg-indigo-50/50 dark:bg-indigo-900/10 border-indigo-200 dark:border-indigo-800" : "bg-white dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800")}>
                  <div className="flex flex-col sm:flex-row gap-4" onClick={() => handleApiSelection(cfg.id)}>
                    <div className="flex items-center gap-3 w-full sm:w-1/3">
                      <input 
                        type="radio" 
                        name="currentApi" 
                        checked={settings.currentApiId === cfg.id}
                        onChange={() => handleApiSelection(cfg.id)}
                        className="w-4 h-4 text-indigo-600 cursor-pointer"
                      />
                      <input 
                        type="text" 
                        value={cfg.name}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => updateApiConfig(cfg.id, 'name', e.target.value)}
                        placeholder="提供商名称 (如 DeepSeek)"
                        className="flex-1 bg-transparent border-b border-zinc-200 dark:border-zinc-800 focus:border-indigo-500 outline-none text-sm font-medium text-zinc-900 dark:text-zinc-100 px-1 py-0.5"
                      />
                    </div>
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <input 
                          type={showKey ? 'text' : 'password'}
                          value={cfg.apiKey}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => updateApiConfig(cfg.id, 'apiKey', e.target.value)}
                          placeholder="API Key (sk-...)"
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm px-2 py-1.5 focus:outline-none focus:border-indigo-500 font-mono"
                        />
                      </div>
                      <div>
                        <input 
                          type="text"
                          value={cfg.baseUrl}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => updateApiConfig(cfg.id, 'baseUrl', e.target.value)}
                          placeholder="Base URL (可选)"
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-sm px-2 py-1.5 focus:outline-none focus:border-indigo-500 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => removeApiConfig(cfg.id)}
                    className="absolute -right-2 -top-2 bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-400 p-1.5 rounded-full hover:bg-red-200 opacity-0 group-hover:opacity-100 transition-opacity sm:opacity-100"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="text-xs text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 flex items-center gap-1"
            >
              {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              {showKey ? '隐藏 API Keys' : '显示 API Keys'}
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">最大视频时长限制 (分钟)</label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="5"
                max="60"
                value={settings.maxDuration}
                onChange={(e) => setSettings({ ...settings, maxDuration: Number(e.target.value) })}
                className="flex-1 accent-indigo-500"
              />
              <span className="text-zinc-700 dark:text-zinc-300 font-mono w-8">{settings.maxDuration}</span>
            </div>
          </div>
        </div>
      </section>

      {/* English Profile */}
      <section className="space-y-4">
        <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-100 border-b border-zinc-200 dark:border-zinc-800 pb-2">我的英语档案</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">完善档案有助于 AI 提供更符合你水平的解析内容。</p>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">当前水平</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {['入门', '进阶', '熟练', '接近母语'].map((level) => (
                <button
                  key={level}
                  onClick={() => setSettings({ ...settings, level })}
                  className={clsx(
                    'px-3 py-2 rounded-lg text-sm transition-colors border',
                    settings.level === level
                      ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-400'
                      : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:border-zinc-700'
                  )}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">薄弱项 (多选)</label>
            <div className="flex flex-wrap gap-2">
              {['词汇量', '听力', '口语表达', '阅读速度', '写作'].map((item) => (
                <button
                  key={item}
                  onClick={() => {
                    const next = settings.weaknesses.includes(item)
                      ? settings.weaknesses.filter((i) => i !== item)
                      : [...settings.weaknesses, item];
                    setSettings({ ...settings, weaknesses: next });
                  }}
                  className={clsx(
                    'px-3 py-1.5 rounded-full text-sm transition-colors border',
                    settings.weaknesses.includes(item)
                      ? 'bg-zinc-100 border-zinc-100 text-zinc-900'
                      : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:border-zinc-700'
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">学习目标 (多选)</label>
            <div className="flex flex-wrap gap-2">
              {['地道口语表达', '学术/专业词汇', '考试提分', '无字幕看懂'].map((item) => (
                <button
                  key={item}
                  onClick={() => {
                    const next = settings.goals.includes(item)
                      ? settings.goals.filter((i) => i !== item)
                      : [...settings.goals, item];
                    setSettings({ ...settings, goals: next });
                  }}
                  className={clsx(
                    'px-3 py-1.5 rounded-full text-sm transition-colors border',
                    settings.goals.includes(item)
                      ? 'bg-zinc-100 border-zinc-100 text-zinc-900'
                      : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:border-zinc-700'
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">自定义提示词 (可选)</label>
            <textarea
              value={settings.customPrompt}
              onChange={(e) => setSettings({ ...settings, customPrompt: e.target.value })}
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-indigo-500/50 min-h-[100px] resize-y"
              placeholder="例如：请使用更专业的学术词汇进行解释，并提供对应的考研真题例句..."
            />
            <p className="text-xs text-zinc-500 mt-1">您可以输入额外的要求，AI 分析时会优先遵循您的自定义提示词。</p>
          </div>
        </div>
      </section>
    </div>
  );
}