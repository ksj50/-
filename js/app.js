/* ==========================================================================
   Routinix Main Application Controller & UI Event Handler
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  let activeCategoryFilter = 'all';
  let selectedAiTasks = [];
  let currentRunningRoutine = null;
  let lastAiGeneratedRoutine = null;

  // Initialize UI
  updateBrandDisplay();
  initTabs();
  initModals();
  renderCategories();
  renderTasks();
  renderRoutines();
  initAiForm();
  initCalendarControls();
  initSettings();

  // Listen for Supabase background data sync
  window.addEventListener('store-synced', () => {
    renderCategories();
    renderTasks();
    renderRoutines();
    initAiForm();
    if (window.calendarView) window.calendarView.render();
  });

  /* ================= TAB ROUTING ================= */
  function initTabs() {
    const navItems = document.querySelectorAll('.nav-item');
    const tabPages = document.querySelectorAll('.tab-page');

    navItems.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTab = btn.getAttribute('data-tab');

        navItems.forEach(i => i.classList.remove('active'));
        tabPages.forEach(p => p.classList.remove('active'));

        btn.classList.add('active');
        const activePage = document.getElementById(targetTab);
        if (activePage) activePage.classList.add('active');

        // Update header text based on active tab
        const titleEl = document.getElementById('page-title');
        const subTitleEl = document.getElementById('page-subtitle');

        if (targetTab === 'routines-tab') {
          titleEl.textContent = '루틴 및 카테고리 관리';
          subTitleEl.textContent = '나만의 맞춤 카테고리와 개별 항목을 자유롭게 등록하세요';
        } else if (targetTab === 'ai-recommend-tab') {
          titleEl.textContent = 'Gemini AI 루틴 맞춤 추천';
          subTitleEl.textContent = '운동/활동 항목과 목적에 맞춰 부상 방지 및 최고 효율 코스를 설계받으세요';
        } else if (targetTab === 'calendar-tab') {
          titleEl.textContent = '📅 일별 루틴 달성 달력';
          subTitleEl.textContent = '매일의 루틴 수행 결과를 기록하고 연속 달성 스트리크(Streak)를 이어가세요';
          window.calendarView.render();
        } else if (targetTab === 'settings-tab') {
          titleEl.textContent = '설정 & Gemini API Key';
          subTitleEl.textContent = 'Google Gemini API 연동 키를 관리합니다';
        }
      });
    });
  }

  /* ================= MODALS ================= */
  function initModals() {
    // Modal Open Buttons
    document.getElementById('btn-open-category-modal')?.addEventListener('click', () => openModal('category-modal'));
    document.getElementById('btn-open-task-modal')?.addEventListener('click', () => {
      populateCategorySelect('task-category-select');
      openModal('task-modal');
    });
    document.getElementById('btn-quick-create-routine')?.addEventListener('click', () => {
      populateCategorySelect('routine-cat-select');
      populateRoutineTaskSelector();
      openModal('routine-modal');
    });

    // Close Buttons
    document.querySelectorAll('[modal-close]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const overlay = e.target.closest('.modal-overlay');
        if (overlay) overlay.classList.remove('active');
      });
    });

    // Save Task
    document.getElementById('btn-save-task')?.addEventListener('click', () => {
      const name = document.getElementById('task-name-input').value.trim();
      const catId = document.getElementById('task-category-select').value;
      const defaultSetting = document.getElementById('task-default-input').value.trim();

      if (!name) return alert('Task 이름을 입력해 주세요.');

      window.store.addTask({
        id: 'task-' + Date.now(),
        categoryId: catId,
        name: name,
        defaultSetting: defaultSetting || '1회'
      });

      document.getElementById('task-name-input').value = '';
      closeModal('task-modal');
      renderTasks();
      initAiForm();
    });

    // Save Category
    document.getElementById('btn-save-category')?.addEventListener('click', () => {
      const name = document.getElementById('cat-name-input').value.trim();
      const activeColorChip = document.querySelector('#cat-color-picker .color-chip.active');
      const color = activeColorChip ? activeColorChip.getAttribute('data-color') : '#6366f1';

      if (!name) return alert('카테고리 이름을 입력해 주세요.');

      window.store.addCategory({
        id: 'cat-' + Date.now(),
        name: name,
        color: color,
        icon: 'ri-bookmark-line',
        isDefault: false
      });

      document.getElementById('cat-name-input').value = '';
      closeModal('category-modal');
      renderCategories();
      initAiForm();
    });

    // Save Routine
    document.getElementById('btn-save-routine')?.addEventListener('click', () => {
      const title = document.getElementById('routine-title-input').value.trim();
      const catId = document.getElementById('routine-cat-select').value;
      const selectedBoxes = document.querySelectorAll('#routine-task-select-list input[type="checkbox"]:checked');
      const selectedTaskIds = Array.from(selectedBoxes).map(b => b.value);

      if (!title) return alert('루틴 제목을 입력해 주세요.');
      if (selectedTaskIds.length === 0) return alert('최소 1개 이상의 Task를 선택해 주세요.');

      window.store.addRoutine({
        id: 'routine-' + Date.now(),
        categoryId: catId,
        title: title,
        totalDuration: selectedTaskIds.length * 15,
        isAiGenerated: false,
        tasks: selectedTaskIds
      });

      document.getElementById('routine-title-input').value = '';
      closeModal('routine-modal');
      renderRoutines();
    });

    // Color Picker Chips listener
    document.querySelectorAll('#cat-color-picker .color-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#cat-color-picker .color-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
      });
    });
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('active');
  }

  function populateCategorySelect(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;
    const categories = window.store.getCategories();
    select.innerHTML = categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  }

  function populateRoutineTaskSelector() {
    const container = document.getElementById('routine-task-select-list');
    if (!container) return;
    const tasks = window.store.getTasks();
    container.innerHTML = tasks.map(t => `
      <label class="task-item" style="cursor:pointer;">
        <div class="task-info">
          <input type="checkbox" value="${t.id}">
          <span class="task-name" style="margin-left:8px;">${t.name}</span>
        </div>
        <span class="task-default">${t.defaultSetting || ''}</span>
      </label>
    `).join('');
  }

  /* ================= CATEGORIES & TASKS RENDERING ================= */
  function renderCategories() {
    const container = document.getElementById('category-pills-container');
    if (!container) return;

    const categories = window.store.getCategories();
    container.innerHTML = `
      <div class="cat-pill ${activeCategoryFilter === 'all' ? 'active' : ''}" data-cat="all">
        <span class="cat-pill-dot" style="background:#6366f1;"></span> 전체
      </div>
    ` + categories.map(c => `
      <div class="cat-pill ${activeCategoryFilter === c.id ? 'active' : ''}" data-cat="${c.id}">
        <span class="cat-pill-dot" style="background:${c.color};"></span> ${c.name}
      </div>
    `).join('');

    container.querySelectorAll('.cat-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        activeCategoryFilter = pill.getAttribute('data-cat');
        renderCategories();
        renderTasks();
        renderRoutines();
      });
    });
  }

  function renderTasks() {
    const container = document.getElementById('task-list-container');
    if (!container) return;

    let tasks = window.store.getTasks();
    const categories = window.store.getCategories();

    if (activeCategoryFilter !== 'all') {
      tasks = tasks.filter(t => t.categoryId === activeCategoryFilter);
    }

    if (tasks.length === 0) {
      container.innerHTML = `<p class="text-muted" style="padding:20px 0; text-align:center;">등록된 항목이 없습니다.</p>`;
      return;
    }

    container.innerHTML = tasks.map(t => {
      const cat = categories.find(c => c.id === t.categoryId) || { name: '기타', color: '#9ca3af' };
      return `
        <div class="task-item">
          <div class="task-info">
            <span class="task-badge" style="background:${cat.color}">${cat.name}</span>
            <span class="task-name">${t.name}</span>
          </div>
          <span class="task-default">${t.defaultSetting || ''}</span>
        </div>
      `;
    }).join('');
  }

  function renderRoutines() {
    const container = document.getElementById('routine-cards-container');
    if (!container) return;

    let routines = window.store.getRoutines();
    const categories = window.store.getCategories();
    const tasks = window.store.getTasks();

    if (activeCategoryFilter !== 'all') {
      routines = routines.filter(r => r.categoryId === activeCategoryFilter);
    }

    if (routines.length === 0) {
      container.innerHTML = `<p class="text-muted" style="padding:20px 0; text-align:center;">등록된 루틴이 없습니다. [새 루틴 만들기]를 클릭해 보세요.</p>`;
      return;
    }

    container.innerHTML = routines.map(r => {
      const cat = categories.find(c => c.id === r.categoryId) || { name: '기타', color: '#9ca3af' };
      const taskNames = r.tasks.map(tid => {
        const found = tasks.find(t => t.id === tid);
        return found ? found.name : tid;
      });

      return `
        <div class="routine-card">
          <div class="routine-card-header">
            <div>
              <span class="task-badge" style="background:${cat.color}; margin-bottom: 6px; display:inline-block;">${cat.name}</span>
              <h5>${r.title}</h5>
            </div>
            <button class="btn btn-primary btn-sm btn-run-routine" data-id="${r.id}">
              <i class="ri-play-fill"></i> 실행
            </button>
          </div>
          <div class="routine-task-tags">
            ${taskNames.map(tn => `<span class="task-tag">${tn}</span>`).join('')}
          </div>
        </div>
      `;
    }).join('');

    // Attach run buttons listener
    container.querySelectorAll('.btn-run-routine').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const routine = routines.find(r => r.id === id);
        if (routine) launchRoutineRunner(routine);
      });
    });
  }

  /* ================= AI FORM & GENERATOR ================= */
  function initAiForm() {
    populateCategorySelect('ai-category-select');

    const catSelect = document.getElementById('ai-category-select');
    if (catSelect) {
      catSelect.addEventListener('change', populateAiTaskChips);
      populateAiTaskChips();
    }

    // Radio Chips
    document.querySelectorAll('#ai-condition-chips .radio-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#ai-condition-chips .radio-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        chip.querySelector('input').checked = true;
      });
    });

    // Generate Button
    document.getElementById('btn-generate-ai-routine')?.addEventListener('click', handleAiGeneration);

    // Save AI Routine Button
    document.getElementById('btn-save-ai-routine')?.addEventListener('click', () => {
      if (!lastAiGeneratedRoutine) return;
      const catSelectVal = document.getElementById('ai-category-select').value;
      
      window.store.addRoutine({
        id: 'routine-' + Date.now(),
        categoryId: catSelectVal,
        title: lastAiGeneratedRoutine.routine_title,
        totalDuration: lastAiGeneratedRoutine.steps.reduce((acc, s) => acc + s.duration_mins, 0),
        isAiGenerated: true,
        tasks: lastAiGeneratedRoutine.steps.map(s => s.task_name)
      });

      alert('AI 추천 루틴이 [내 루틴 목록]에 추가되었습니다!');
      renderRoutines();
    });
  }

  function populateAiTaskChips() {
    const container = document.getElementById('ai-task-selector');
    if (!container) return;

    const selectedCatId = document.getElementById('ai-category-select').value;
    const tasks = window.store.getTasks().filter(t => t.categoryId === selectedCatId || true); // Allow all or cat-specific

    selectedAiTasks = [];
    container.innerHTML = tasks.map(t => `
      <div class="task-chip" data-id="${t.id}" data-name="${t.name}">
        ${t.name}
      </div>
    `).join('');

    container.querySelectorAll('.task-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        chip.classList.toggle('selected');
        const id = chip.getAttribute('data-id');
        const name = chip.getAttribute('data-name');

        if (chip.classList.contains('selected')) {
          selectedAiTasks.push({ id, name });
        } else {
          selectedAiTasks = selectedAiTasks.filter(t => t.id !== id);
        }
      });
    });
  }

  async function handleAiGeneration() {
    const catId = document.getElementById('ai-category-select').value;
    const categories = window.store.getCategories();
    const selectedCategory = categories.find(c => c.id === catId) || { name: '운동' };

    const duration = document.getElementById('ai-duration-select').value;
    const goal = document.getElementById('ai-goal-select').value;
    const condition = document.querySelector('input[name="ai-condition"]:checked')?.value || '보통';

    document.getElementById('ai-placeholder').style.display = 'none';
    document.getElementById('ai-result-container').style.display = 'none';
    document.getElementById('ai-loading').style.display = 'block';

    try {
      const result = await window.aiService.generateRoutine({
        category: selectedCategory,
        tasks: selectedAiTasks,
        targetDuration: duration,
        goal: goal,
        condition: condition
      });

      lastAiGeneratedRoutine = result;

      document.getElementById('ai-loading').style.display = 'none';
      document.getElementById('ai-result-container').style.display = 'block';
      document.getElementById('btn-save-ai-routine').style.display = 'inline-flex';

      // Render AI Output
      document.getElementById('res-routine-title').textContent = result.routine_title;
      document.getElementById('res-duration-tag').innerHTML = `<i class="ri-time-line"></i> ${duration}분`;
      document.getElementById('res-difficulty-tag').innerHTML = `<i class="ri-dashboard-line"></i> ${result.difficulty || '중급'}`;
      document.getElementById('res-coaching-note').textContent = result.coaching_note;

      const stepsContainer = document.getElementById('res-steps-timeline');
      stepsContainer.innerHTML = result.steps.map(s => `
        <div class="timeline-step">
          <div class="step-num ${s.is_ai_added ? 'ai-added' : ''}">${s.order}</div>
          <div class="step-content">
            <div class="step-title-row">
              <span class="step-title">
                ${s.task_name} ${s.is_ai_added ? '<span class="badge-sparkle">AI 추가</span>' : ''}
              </span>
              <span class="step-duration">${s.duration_mins}분</span>
            </div>
            <p class="step-reason">${s.reason}</p>
          </div>
        </div>
      `).join('');

    } catch (err) {
      console.error(err);
      alert('AI 추천 생성 중 오류가 발생했습니다.');
      document.getElementById('ai-loading').style.display = 'none';
      document.getElementById('ai-placeholder').style.display = 'block';
    }
  }

  /* ================= ROUTINE RUNNER ================= */
  function launchRoutineRunner(routine) {
    currentRunningRoutine = routine;
    const tasks = window.store.getTasks();

    document.getElementById('runner-routine-title').textContent = routine.title;
    
    const container = document.getElementById('runner-steps-container');
    const taskDetails = routine.tasks.map(t => {
      if (typeof t === 'string') {
        const found = tasks.find(item => item.id === t);
        return found ? found.name : t;
      }
      return t;
    });

    container.innerHTML = taskDetails.map((tName, idx) => `
      <label class="task-item" style="cursor:pointer; margin-bottom:10px;">
        <div class="task-info">
          <input type="checkbox" class="runner-step-check" data-idx="${idx}">
          <span class="task-name" style="margin-left:8px;">${idx + 1}. ${tName}</span>
        </div>
        <i class="ri-check-line" style="color:var(--text-muted);"></i>
      </label>
    `).join('');

    updateRunnerProgress();

    container.querySelectorAll('.runner-step-check').forEach(chk => {
      chk.addEventListener('change', updateRunnerProgress);
    });

    openModal('runner-modal');
  }

  function updateRunnerProgress() {
    const checks = document.querySelectorAll('.runner-step-check');
    const checkedCount = Array.from(checks).filter(c => c.checked).length;
    const pct = checks.length > 0 ? Math.round((checkedCount / checks.length) * 100) : 0;

    document.getElementById('runner-progress').style.width = `${pct}%`;
  }

  document.getElementById('btn-complete-routine-run')?.addEventListener('click', () => {
    if (!currentRunningRoutine) return;

    const todayStr = window.calendarView.formatDateStr(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

    window.store.addCompletionLog({
      date: todayStr,
      routineTitle: currentRunningRoutine.title,
      categoryId: currentRunningRoutine.categoryId,
      duration: currentRunningRoutine.totalDuration || 30
    });

    alert('🎉 축하합니다! 루틴 달성이 기록되었습니다. 달력에서 확인해 보세요!');
    closeModal('runner-modal');
    window.calendarView.render();
  });

  function updateBrandDisplay() {
    const nickname = window.store.getNickname();
    const brandTitle = document.getElementById('brand-nickname');
    if (brandTitle) {
      brandTitle.textContent = `${nickname}의 루틴`;
    }
    const nicknameInput = document.getElementById('user-nickname-input');
    if (nicknameInput) {
      nicknameInput.value = nickname;
    }
  }

  /* ================= CALENDAR CONTROLS ================= */
  function initCalendarControls() {
    document.getElementById('cal-prev-month')?.addEventListener('click', () => window.calendarView.prevMonth());
    document.getElementById('cal-next-month')?.addEventListener('click', () => window.calendarView.nextMonth());
  }

  /* ================= SETTINGS ================= */
  function initSettings() {
    const apiKeyInput = document.getElementById('gemini-api-key-input');
    if (apiKeyInput) {
      apiKeyInput.value = window.store.getApiKey();
    }

    document.getElementById('btn-save-nickname')?.addEventListener('click', () => {
      const val = document.getElementById('user-nickname-input').value.trim();
      if (!val) return alert('닉네임을 입력해 주세요.');
      window.store.saveNickname(val);
      updateBrandDisplay();
      alert(`닉네임이 [${val}] (으)로 설정되었습니다!`);
    });

    document.getElementById('brand-area')?.addEventListener('click', () => {
      const current = window.store.getNickname();
      const newName = prompt('새 닉네임을 입력하세요:', current);
      if (newName && newName.trim()) {
        window.store.saveNickname(newName.trim());
        updateBrandDisplay();
      }
    });

    document.getElementById('btn-save-api-key')?.addEventListener('click', () => {
      const val = document.getElementById('gemini-api-key-input').value.trim();
      window.store.saveApiKey(val);
      alert('Gemini API 키가 저장되었습니다!');
    });

    document.getElementById('btn-reset-demo-data')?.addEventListener('click', () => {
      if (confirm('모든 데이터를 초기 샘플로 리셋하시겠습니까?')) {
        window.store.resetAllData();
        location.reload();
      }
    });
  }
});
