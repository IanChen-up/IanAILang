import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8001/api', // Adjust base URL as needed
});

api.interceptors.request.use((config) => {
  const userStr = localStorage.getItem('ian_user');
  let userId = 0;
  let token = '';
  if (userStr) {
    try {
      const user = JSON.parse(userStr);
      userId = user.id || 0;
      token = user.token || '';
    } catch (e) {}
  }
  config.headers['X-User-ID'] = userId;
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: async (payload: any) => {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
  register: async (payload: any) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  }
};

export const videoApi = {
  updateTranscript: async (id: number | string, transcript?: any[], bilingual_transcript?: any[]) => {
    const data: any = {};
    if (transcript) data.transcript = transcript;
    if (bilingual_transcript) data.bilingual_transcript = bilingual_transcript;
    const response = await api.put(`/videos/${id}/transcript`, data);
    return response.data;
  },
  estimateCost: async (url: string) => {
    const { data } = await api.post('/estimate-cost', { url });
    return data;
  },
  startProcessing: async (url: string) => {
    const { data } = await api.post('/videos', { url });
    return data;
  },
  cancelProcessing: async (id: string | number) => {
    const { data } = await api.post(`/videos/${id}/cancel`);
    return data;
  },
  getVideos: async () => {
    const { data } = await api.get('/videos');
    return data;
  },
  getVideo: async (id: string) => {
    const { data } = await api.get(`/videos/${id}`);
    return data;
  },
  deleteVideo: async (id: string | number) => {
    const { data } = await api.delete(`/videos/${id}`);
    return data;
  },
  clearAllVideos: async () => {
    const { data } = await api.delete('/videos/all');
    return data;
  },
  updateNotes: async (id: string | number, notes: any[]) => {
    const { data } = await api.put(`/videos/${id}/notes`, { notes });
    return data;
  },
};

export const vocabApi = {
  addVocab: async (payload: { video_id?: number, word: string, translation?: string, original_sentence?: string }) => {
    const { data } = await api.post('/vocabulary', payload);
    return data;
  },
  getVocab: async () => {
    const { data } = await api.get('/vocabulary');
    return data;
  },
  deleteVocab: async (id: number) => {
    const { data } = await api.delete(`/vocabulary/${id}`);
    return data;
  },
  clearAllVocab: async () => {
    const { data } = await api.delete('/vocabulary/all');
    return data;
  }
};

export const statsApi = {
  getStats: async () => {
    const { data } = await api.get('/stats');
    return data;
  },
  addLearningTime: async (seconds: number) => {
    const { data } = await api.post('/stats/learning-time', { seconds });
    return data;
  }
};

export const settingsApi = {
  getSettings: async () => {
    const { data } = await api.get('/settings');
    return data;
  },
  updateSettings: async (payload: any) => {
    const { data } = await api.post('/settings', payload);
    return data;
  }
};

export const qaApi = {
  ask: async (video_id: number, question: string) => {
    const { data } = await api.post('/qa', { video_id, question });
    return data;
  }
};
