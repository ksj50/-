/* ==========================================================================
   Routinix AI Recommendation Service (Gemini API & Smart Generator Engine)
   ========================================================================== */

class AIService {
  async generateRoutine({ category, tasks, targetDuration, goal, condition }) {
    const apiKey = window.store.getApiKey();

    if (apiKey && apiKey.trim().length > 0) {
      try {
        return await this.callGeminiAPI({ apiKey, category, tasks, targetDuration, goal, condition });
      } catch (err) {
        console.warn('Gemini API call failed, falling back to built-in Smart Generator:', err);
        return this.generateSmartFallback({ category, tasks, targetDuration, goal, condition });
      }
    } else {
      // Simulate network delay for natural experience
      await new Promise(resolve => setTimeout(resolve, 1200));
      return this.generateSmartFallback({ category, tasks, targetDuration, goal, condition });
    }
  }

  async callGeminiAPI({ apiKey, category, tasks, targetDuration, goal, condition }) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const taskNames = tasks.map(t => t.name).join(', ');
    const systemPrompt = `너는 전문 라이프스타일 및 헬스 코치이다. 사용자의 입력 항목과 가이드라인을 바탕으로 효율성과 부상 방지가 고려된 최적의 루틴 타임라인을 작성해라. 반드시 다음 JSON 구조로만 답변해야 한다:
{
  "routine_title": "루틴 제목",
  "difficulty": "초급/중급/상급",
  "coaching_note": "코칭 조언 요약",
  "steps": [
    {
      "order": 1,
      "task_name": "항목명",
      "is_ai_added": false,
      "duration_mins": 10,
      "reason": "순서 배치 이유"
    }
  ]
}`;

    const userPrompt = `
[카테고리]: ${category.name}
[선택 항목]: ${taskNames || '없음'}
[할당 시간]: ${targetDuration}분
[목표]: ${goal}
[컨디션]: ${condition}

위 조건으로 웜업, 본 과정, 쿨다운/마무리를 논리적인 순서로 구성해라. 부족한 과정이 있다면 is_ai_added: true로 스트레칭이나 휴식 등을 추가해줘.
`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        generationConfig: { responseMimeType: 'application/json' }
      })
    });

    const data = await response.json();
    const textContent = data.candidates[0].content.parts[0].text;
    return JSON.parse(textContent);
  }

  generateSmartFallback({ category, tasks, targetDuration, goal, condition }) {
    const isExercise = category.name.includes('운동');
    const totalDuration = parseInt(targetDuration, 10) || 60;
    const taskCount = tasks.length || 1;

    let steps = [];
    let order = 1;

    // 1. Warm-up phase (Always AI added for safety/efficiency)
    if (isExercise) {
      steps.push({
        order: order++,
        task_name: '관절 및 체온 상승 동적 스트레칭',
        is_ai_added: true,
        duration_mins: 5,
        reason: '운동 전 부상 방지 및 근육 관절 가동범위 확보'
      });
    } else {
      steps.push({
        order: order++,
        task_name: '환경 정리 & 1분 생각 정리',
        is_ai_added: true,
        duration_mins: 5,
        reason: '본 작업 전 몰입도(Focus)를 높이기 위한 마인드 세팅'
      });
    }

    // 2. Core selected tasks
    const remainingTime = totalDuration - 10; // 10 mins for warmup/cooldown
    const timePerTask = Math.max(5, Math.floor(remainingTime / taskCount));

    tasks.forEach((t, idx) => {
      let reason = '';
      if (isExercise) {
        if (t.name.includes('프레스') || t.name.includes('스쿼트')) {
          reason = '에너지가 가장 충만한 초반부에 대근육 근력 운동 배치';
        } else if (t.name.includes('런닝') || t.name.includes('사이클')) {
          reason = '근력 운동 후 심박수를 유지하며 체지방 연소를 극대화하는 유산소 배치';
        } else {
          reason = `${goal} 목표에 맞춘 주요 코스 순서 수행`;
        }
      } else {
        reason = `${category.name} 목표 달성을 위한 ${idx + 1}번째 실행 스텝`;
      }

      steps.push({
        order: order++,
        task_name: t.name,
        is_ai_added: false,
        duration_mins: timePerTask,
        reason: reason
      });
    });

    // 3. Cool-down / Wrap-up phase (AI added)
    if (isExercise) {
      steps.push({
        order: order++,
        task_name: '하체/전신 정적 스트레칭 & 쿨다운',
        is_ai_added: true,
        duration_mins: 5,
        reason: '심박수 안정화 및 젖산 분해 축적 방지'
      });
    } else {
      steps.push({
        order: order++,
        task_name: '오늘의 결과 체크 & 피드백',
        is_ai_added: true,
        duration_mins: 5,
        reason: '피로도 체크 및 성취감 고취'
      });
    }

    const titlePrefix = category.name;
    const goalShort = goal.split('&')[0].trim();

    return {
      routine_title: `${titlePrefix} 맞춤 코스 (${goalShort} ${totalDuration}분)`,
      difficulty: condition.includes('피곤') ? '쉬움' : (totalDuration > 60 ? '상급' : '중급'),
      coaching_note: `${condition} 컨디션과 ${goal} 목표를 완벽히 반영한 AI 추천 순서입니다. 웜업과 쿨다운을 준수하여 최고의 효과를 얻으세요!`,
      steps: steps
    };
  }
}

window.aiService = new AIService();
