/* ==========================================================================
   Routinix Calendar Dashboard & Daily Routine Completion Tracker
   ========================================================================== */

class CalendarView {
  constructor() {
    const now = new Date();
    this.currentYear = now.getFullYear();
    this.currentMonth = now.getMonth(); // 0 - 11
    this.selectedDateStr = this.formatDateStr(now.getFullYear(), now.getMonth(), now.getDate());
  }

  formatDateStr(year, month, day) {
    const m = String(month + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${year}-${m}-${d}`;
  }

  render() {
    this.renderMonthHeader();
    this.renderGrid();
    this.renderSelectedDateDetails();
    this.updateStats();
  }

  renderMonthHeader() {
    const headerTitle = document.getElementById('calendar-month-year');
    if (headerTitle) {
      headerTitle.textContent = `${this.currentYear}년 ${this.currentMonth + 1}월`;
    }
  }

  renderGrid() {
    const grid = document.getElementById('calendar-days-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const firstDay = new Date(this.currentYear, this.currentMonth, 1).getDay();
    const daysInMonth = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();
    const todayStr = this.formatDateStr(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

    const logs = window.store.getCompletionLogs();
    const logsByDate = {};
    logs.forEach(log => {
      if (!logsByDate[log.date]) logsByDate[log.date] = [];
      logsByDate[log.date].push(log);
    });

    // Empty cells before 1st of month
    for (let i = 0; i < firstDay; i++) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'cal-day empty';
      grid.appendChild(emptyDiv);
    }

    // Days of month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = this.formatDateStr(this.currentYear, this.currentMonth, day);
      const dayLogs = logsByDate[dateStr] || [];

      const dayCell = document.createElement('div');
      dayCell.className = `cal-day ${dateStr === todayStr ? 'today' : ''} ${dateStr === this.selectedDateStr ? 'selected' : ''}`;
      dayCell.setAttribute('data-date', dateStr);

      const dayNum = document.createElement('span');
      dayNum.className = 'day-num';
      dayNum.textContent = day;
      dayCell.appendChild(dayNum);

      if (dayLogs.length > 0) {
        const badge = document.createElement('div');
        badge.className = 'completion-badge';
        badge.textContent = `✓ ${dayLogs.length}개`;
        dayCell.appendChild(badge);

        const dotsContainer = document.createElement('div');
        dotsContainer.className = 'day-status-dots';
        dayLogs.forEach(() => {
          const dot = document.createElement('span');
          dot.className = 'status-dot';
          dotsContainer.appendChild(dot);
        });
        dayCell.appendChild(dotsContainer);
      }

      dayCell.addEventListener('click', () => {
        this.selectedDateStr = dateStr;
        this.renderGrid();
        this.renderSelectedDateDetails();
      });

      grid.appendChild(dayCell);
    }
  }

  renderSelectedDateDetails() {
    const titleEl = document.getElementById('selected-date-title');
    const container = document.getElementById('selected-date-logs-container');
    if (!container) return;

    const parts = this.selectedDateStr.split('-');
    if (titleEl) {
      titleEl.innerHTML = `<i class="ri-calendar-event-line"></i> ${parseInt(parts[1], 10)}월 ${parseInt(parts[2], 10)}일 루틴 달성 내역`;
    }

    const logs = window.store.getCompletionLogs().filter(l => l.date === this.selectedDateStr);
    const categories = window.store.getCategories();

    if (logs.length === 0) {
      container.innerHTML = `
        <div class="ai-result-placeholder" style="padding: 30px 10px;">
          <i class="ri-calendar-check-line" style="font-size:32px;"></i>
          <p>선택한 날짜에 완료된 루틴이 없습니다.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = logs.map(log => {
      const cat = categories.find(c => c.id === log.categoryId) || { name: '기타', color: '#9ca3af' };
      return `
        <div class="task-item" style="border-left: 4px solid ${cat.color}; margin-bottom: 10px;">
          <div class="task-info">
            <span class="task-badge" style="background:${cat.color}">${cat.name}</span>
            <div>
              <div class="task-name">${log.routineTitle}</div>
              <div class="task-default">${log.duration}분 소요 • 달성 완료!</div>
            </div>
          </div>
          <i class="ri-checkbox-circle-fill" style="color:var(--accent-success); font-size: 20px;"></i>
        </div>
      `;
    }).join('');
  }

  updateStats() {
    const logs = window.store.getCompletionLogs();
    
    // Calculate current month total completed
    const currentMonthPrefix = `${this.currentYear}-${String(this.currentMonth + 1).padStart(2, '0')}`;
    const monthLogs = logs.filter(l => l.date.startsWith(currentMonthPrefix));
    
    const countEl = document.getElementById('stat-completed-count');
    if (countEl) countEl.textContent = `${monthLogs.length}회`;

    // Completion rate estimate based on days passed in current month
    const now = new Date();
    const daysPassed = (this.currentYear === now.getFullYear() && this.currentMonth === now.getMonth())
      ? now.getDate()
      : new Date(this.currentYear, this.currentMonth + 1, 0).getDate();

    const uniqueDaysWithLogs = new Set(monthLogs.map(l => l.date)).size;
    const rate = Math.round((uniqueDaysWithLogs / Math.max(1, daysPassed)) * 100);

    const rateEl = document.getElementById('stat-completion-rate');
    if (rateEl) rateEl.textContent = `${Math.min(100, rate)}%`;

    // Calculate Streak
    const streak = this.calculateStreak(logs);
    const streakEl = document.getElementById('sidebar-streak-count');
    if (streakEl) streakEl.textContent = `${streak} 일째`;
  }

  calculateStreak(logs) {
    if (!logs || logs.length === 0) return 0;

    const dates = Array.from(new Set(logs.map(l => l.date))).sort().reverse();
    const today = new Date();
    let streak = 0;
    let checkDate = new Date(today);

    // Format YYYY-MM-DD
    const toStr = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    let currentDateStr = toStr(checkDate);
    
    // If no log today, check starting from yesterday
    if (!dates.includes(currentDateStr)) {
      checkDate.setDate(checkDate.getDate() - 1);
      currentDateStr = toStr(checkDate);
    }

    while (dates.includes(currentDateStr)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
      currentDateStr = toStr(checkDate);
    }

    return streak;
  }

  nextMonth() {
    this.currentMonth++;
    if (this.currentMonth > 11) {
      this.currentMonth = 0;
      this.currentYear++;
    }
    this.render();
  }

  prevMonth() {
    this.currentMonth--;
    if (this.currentMonth < 0) {
      this.currentMonth = 11;
      this.currentYear--;
    }
    this.render();
  }
}

window.calendarView = new CalendarView();
