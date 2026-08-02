/* ==========================================================================
   Routinix Data Store & Supabase Sync Manager
   ========================================================================== */

const STORE_KEYS = {
  CATEGORIES: 'routinix_categories_v1',
  TASKS: 'routinix_tasks_v1',
  ROUTINES: 'routinix_routines_v1',
  COMPLETION_LOGS: 'routinix_completion_logs_v1',
  SETTINGS: 'routinix_settings_v1'
};

const DEFAULT_CATEGORIES = [
  { id: 'cat-1', name: '운동', color: '#ff5757', icon: 'ri-run-line', isDefault: true },
  { id: 'cat-2', name: '아침', color: '#ffde59', icon: 'ri-sun-line', isDefault: true },
  { id: 'cat-3', name: '저녁', color: '#8c52ff', icon: 'ri-moon-clear-line', isDefault: true },
  { id: 'cat-4', name: '건강', color: '#7ed957', icon: 'ri-heart-pulse-line', isDefault: true },
  { id: 'cat-5', name: '회사', color: '#5271ff', icon: 'ri-briefcase-line', isDefault: true },
  { id: 'cat-6', name: '학교', color: '#00c2cb', icon: 'ri-building-4-line', isDefault: true },
  { id: 'cat-7', name: '학업', color: '#ff914d', icon: 'ri-book-open-line', isDefault: true },
  { id: 'cat-8', name: '시험', color: '#ff66c4', icon: 'ri-pencil-ruler-line', isDefault: true },
  { id: 'cat-9', name: '기타', color: '#9ca3af', icon: 'ri-more-line', isDefault: true }
];

const DEFAULT_TASKS = [
  { id: 'task-1', categoryId: 'cat-1', name: '레그 프레스', defaultSetting: '15회 4세트' },
  { id: 'task-2', categoryId: 'cat-1', name: '런닝머신 (인클라인)', defaultSetting: '25분' },
  { id: 'task-3', categoryId: 'cat-1', name: '실내 사이클', defaultSetting: '20분 인터벌' },
  { id: 'task-4', categoryId: 'cat-1', name: '맨몸 스쿼트', defaultSetting: '20회 3세트' },
  { id: 'task-5', categoryId: 'cat-2', name: '미온수 500ml 마시기', defaultSetting: '1회' },
  { id: 'task-6', categoryId: 'cat-2', name: '5분 아침 스트레칭', defaultSetting: '5분' },
  { id: 'task-7', categoryId: 'cat-7', name: '영단어 50개 암기', defaultSetting: '30분' },
  { id: 'task-8', categoryId: 'cat-4', name: '멀티비타민 & 유산균 섭취', defaultSetting: '1회' }
];

const DEFAULT_ROUTINES = [
  {
    id: 'routine-1',
    categoryId: 'cat-1',
    title: '퇴근 후 하체 & 체지방 타격',
    totalDuration: 60,
    isAiGenerated: false,
    tasks: ['task-1', 'task-4', 'task-2', 'task-3']
  },
  {
    id: 'routine-2',
    categoryId: 'cat-2',
    title: '상쾌한 활력 아침 루틴',
    totalDuration: 15,
    isAiGenerated: false,
    tasks: ['task-5', 'task-6', 'task-8']
  }
];

class Store {
  constructor() {
    this.init();
  }

  init() {
    if (!localStorage.getItem(STORE_KEYS.CATEGORIES)) {
      this.saveCategories(DEFAULT_CATEGORIES);
    }
    if (!localStorage.getItem(STORE_KEYS.TASKS)) {
      this.saveTasks(DEFAULT_TASKS);
    }
    if (!localStorage.getItem(STORE_KEYS.ROUTINES)) {
      this.saveRoutines(DEFAULT_ROUTINES);
    }
    if (!localStorage.getItem(STORE_KEYS.COMPLETION_LOGS)) {
      const sampleLogs = [
        { date: '2026-08-01', routineTitle: '퇴근 후 하체 & 체지방 타격', categoryId: 'cat-1', duration: 60 },
        { date: '2026-08-01', routineTitle: '상쾌한 활력 아침 루틴', categoryId: 'cat-2', duration: 15 },
        { date: '2026-08-02', routineTitle: '상쾌한 활력 아침 루틴', categoryId: 'cat-2', duration: 15 }
      ];
      this.saveCompletionLogs(sampleLogs);
    }

    // Async sync with Supabase backend
    setTimeout(() => this.syncWithSupabase(), 300);
  }

  async syncWithSupabase() {
    if (!window.supabaseClient) return;

    try {
      // 1. Fetch Categories
      const { data: dbCategories, error: catErr } = await window.supabaseClient
        .from('categories')
        .select('*');

      if (!catErr && dbCategories && dbCategories.length > 0) {
        const categories = dbCategories.map(c => ({
          id: c.id,
          name: c.name,
          color: c.color,
          icon: c.icon,
          isDefault: c.is_default
        }));
        this.saveCategories(categories);
      }

      // 2. Fetch Tasks
      const { data: dbTasks, error: taskErr } = await window.supabaseClient
        .from('tasks')
        .select('*');

      if (!taskErr && dbTasks && dbTasks.length > 0) {
        const tasks = dbTasks.map(t => ({
          id: t.id,
          categoryId: t.category_id,
          name: t.name,
          defaultSetting: t.default_setting
        }));
        this.saveTasks(tasks);
      }

      // 3. Fetch Routines & Routine Tasks
      const { data: dbRoutines, error: rtErr } = await window.supabaseClient
        .from('routines')
        .select('*, routine_tasks(*)');

      if (!rtErr && dbRoutines && dbRoutines.length > 0) {
        const routines = dbRoutines.map(r => {
          const taskIds = r.routine_tasks && r.routine_tasks.length > 0
            ? r.routine_tasks.sort((a, b) => a.sequence_order - b.sequence_order).map(rt => rt.task_id)
            : [];

          return {
            id: r.id,
            categoryId: r.category_id,
            title: r.title,
            totalDuration: r.total_duration,
            isAiGenerated: r.is_ai_generated,
            tasks: taskIds.length > 0 ? taskIds : ['task-1', 'task-2']
          };
        });
        this.saveRoutines(routines);
      }

      // 4. Fetch Completion Logs
      const { data: dbLogs, error: logErr } = await window.supabaseClient
        .from('completion_logs')
        .select('*');

      if (!logErr && dbLogs && dbLogs.length > 0) {
        const logs = dbLogs.map(l => ({
          id: l.id,
          routineId: l.routine_id,
          routineTitle: l.routine_title,
          categoryId: l.category_id,
          date: l.completed_date,
          duration: l.duration_mins
        }));
        this.saveCompletionLogs(logs);
      }

      // Trigger custom sync event for UI refresh
      window.dispatchEvent(new CustomEvent('store-synced'));
      console.log('🔄 Data Synced with Supabase successfully.');
    } catch (err) {
      console.warn('⚠️ Supabase Sync Notice:', err);
    }
  }

  // Categories
  getCategories() {
    return JSON.parse(localStorage.getItem(STORE_KEYS.CATEGORIES)) || DEFAULT_CATEGORIES;
  }
  saveCategories(categories) {
    localStorage.setItem(STORE_KEYS.CATEGORIES, JSON.stringify(categories));
  }
  async addCategory(category) {
    const categories = this.getCategories();
    categories.push(category);
    this.saveCategories(categories);

    if (window.supabaseClient) {
      try {
        await window.supabaseClient.from('categories').insert([{
          id: category.id,
          name: category.name,
          color: category.color,
          icon: category.icon || 'ri-bookmark-line',
          is_default: category.isDefault || false
        }]);
      } catch (e) {
        console.warn('Supabase Category Insert Notice:', e);
      }
    }
  }

  // Tasks
  getTasks() {
    return JSON.parse(localStorage.getItem(STORE_KEYS.TASKS)) || DEFAULT_TASKS;
  }
  saveTasks(tasks) {
    localStorage.setItem(STORE_KEYS.TASKS, JSON.stringify(tasks));
  }
  async addTask(task) {
    const tasks = this.getTasks();
    tasks.push(task);
    this.saveTasks(tasks);

    if (window.supabaseClient) {
      try {
        await window.supabaseClient.from('tasks').insert([{
          id: task.id,
          category_id: task.categoryId,
          name: task.name,
          default_setting: task.defaultSetting || ''
        }]);
      } catch (e) {
        console.warn('Supabase Task Insert Notice:', e);
      }
    }
  }

  // Routines
  getRoutines() {
    return JSON.parse(localStorage.getItem(STORE_KEYS.ROUTINES)) || DEFAULT_ROUTINES;
  }
  saveRoutines(routines) {
    localStorage.setItem(STORE_KEYS.ROUTINES, JSON.stringify(routines));
  }
  async addRoutine(routine) {
    const routines = this.getRoutines();
    routines.unshift(routine);
    this.saveRoutines(routines);

    if (window.supabaseClient) {
      try {
        // Insert Routine
        await window.supabaseClient.from('routines').insert([{
          id: routine.id,
          category_id: routine.categoryId,
          title: routine.title,
          total_duration: routine.totalDuration,
          is_ai_generated: routine.isAiGenerated
        }]);

        // Insert Routine_Tasks mapping
        if (Array.isArray(routine.tasks) && routine.tasks.length > 0) {
          const mappingRows = routine.tasks.map((t, idx) => ({
            routine_id: routine.id,
            task_id: typeof t === 'string' && t.startsWith('task-') ? t : 'task-1',
            sequence_order: idx + 1,
            duration_mins: 15,
            ai_reasoning: routine.isAiGenerated ? 'AI 추천 스텝' : '사용자 구성 스텝'
          }));
          await window.supabaseClient.from('routine_tasks').insert(mappingRows);
        }
      } catch (e) {
        console.warn('Supabase Routine Insert Notice:', e);
      }
    }
  }

  // Completion Calendar Logs
  getCompletionLogs() {
    return JSON.parse(localStorage.getItem(STORE_KEYS.COMPLETION_LOGS)) || [];
  }
  saveCompletionLogs(logs) {
    localStorage.setItem(STORE_KEYS.COMPLETION_LOGS, JSON.stringify(logs));
  }
  async addCompletionLog(log) {
    const logs = this.getCompletionLogs();
    logs.push(log);
    this.saveCompletionLogs(logs);

    if (window.supabaseClient) {
      try {
        await window.supabaseClient.from('completion_logs').insert([{
          routine_id: log.routineId || null,
          routine_title: log.routineTitle,
          category_id: log.categoryId,
          completed_date: log.date,
          duration_mins: log.duration || 30
        }]);
      } catch (e) {
        console.warn('Supabase Completion Log Insert Notice:', e);
      }
    }
  }

  // Settings / Nickname & Gemini API Key
  getNickname() {
    const settings = JSON.parse(localStorage.getItem(STORE_KEYS.SETTINGS)) || {};
    return settings.nickname || '김루틴';
  }
  saveNickname(nickname) {
    const settings = JSON.parse(localStorage.getItem(STORE_KEYS.SETTINGS)) || {};
    settings.nickname = nickname;
    localStorage.setItem(STORE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  getApiKey() {
    const settings = JSON.parse(localStorage.getItem(STORE_KEYS.SETTINGS)) || {};
    return settings.apiKey || '';
  }
  saveApiKey(apiKey) {
    const settings = JSON.parse(localStorage.getItem(STORE_KEYS.SETTINGS)) || {};
    settings.apiKey = apiKey;
    localStorage.setItem(STORE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  resetAllData() {
    localStorage.removeItem(STORE_KEYS.CATEGORIES);
    localStorage.removeItem(STORE_KEYS.TASKS);
    localStorage.removeItem(STORE_KEYS.ROUTINES);
    localStorage.removeItem(STORE_KEYS.COMPLETION_LOGS);
    this.init();
  }
}

window.store = new Store();
