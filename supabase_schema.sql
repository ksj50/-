-- ==========================================================================
-- Routinix Supabase Database Schema & Initial Data
-- URL: https://nhagkbnzsgixxgbopxjp.supabase.co
-- ==========================================================================

-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Table (사용자 테이블)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(255) NOT NULL DEFAULT '김루틴',
    email VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert Default Demo User
INSERT INTO users (id, username, email) 
VALUES ('00000000-0000-0000-0000-000000000001', '김루틴', 'kim@routine.app')
ON CONFLICT (id) DO NOTHING;

-- 2. Categories Table (카테고리 테이블)
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(100) PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(50) NOT NULL DEFAULT '#6366f1',
    icon VARCHAR(100) DEFAULT 'ri-bookmark-line',
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Tasks Table (개별 항목 테이블)
CREATE TABLE IF NOT EXISTS tasks (
    id VARCHAR(100) PRIMARY KEY,
    category_id VARCHAR(100) REFERENCES categories(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    default_setting VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Routines Table (루틴 테이블)
CREATE TABLE IF NOT EXISTS routines (
    id VARCHAR(100) PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    category_id VARCHAR(100) REFERENCES categories(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    total_duration INT DEFAULT 30,
    is_ai_generated BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Routine_Tasks Table (루틴-항목 매핑 테이블)
CREATE TABLE IF NOT EXISTS routine_tasks (
    id SERIAL PRIMARY KEY,
    routine_id VARCHAR(100) REFERENCES routines(id) ON DELETE CASCADE,
    task_id VARCHAR(100) REFERENCES tasks(id) ON DELETE CASCADE,
    sequence_order INT NOT NULL,
    duration_mins INT,
    reps_sets VARCHAR(100),
    ai_reasoning TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Completion_Logs Table (일별 루틴 달성 달력 로그 테이블)
CREATE TABLE IF NOT EXISTS completion_logs (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    routine_id VARCHAR(100) REFERENCES routines(id) ON DELETE SET NULL,
    routine_title VARCHAR(255) NOT NULL,
    category_id VARCHAR(100) REFERENCES categories(id) ON DELETE CASCADE,
    completed_date DATE NOT NULL DEFAULT CURRENT_DATE,
    duration_mins INT DEFAULT 30,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS Policies (Allow Read/Write for Client App)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE routines ENABLE ROW LEVEL SECURITY;
ALTER TABLE routine_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE completion_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public select on users" ON users FOR SELECT USING (true);
CREATE POLICY "Allow public insert on users" ON users FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on users" ON users FOR UPDATE USING (true);

CREATE POLICY "Allow public select on categories" ON categories FOR SELECT USING (true);
CREATE POLICY "Allow public insert on categories" ON categories FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on categories" ON categories FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on categories" ON categories FOR DELETE USING (true);

CREATE POLICY "Allow public select on tasks" ON tasks FOR SELECT USING (true);
CREATE POLICY "Allow public insert on tasks" ON tasks FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on tasks" ON tasks FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on tasks" ON tasks FOR DELETE USING (true);

CREATE POLICY "Allow public select on routines" ON routines FOR SELECT USING (true);
CREATE POLICY "Allow public insert on routines" ON routines FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on routines" ON routines FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on routines" ON routines FOR DELETE USING (true);

CREATE POLICY "Allow public select on routine_tasks" ON routine_tasks FOR SELECT USING (true);
CREATE POLICY "Allow public insert on routine_tasks" ON routine_tasks FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on routine_tasks" ON routine_tasks FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on routine_tasks" ON routine_tasks FOR DELETE USING (true);

CREATE POLICY "Allow public select on completion_logs" ON completion_logs FOR SELECT USING (true);
CREATE POLICY "Allow public insert on completion_logs" ON completion_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on completion_logs" ON completion_logs FOR UPDATE USING (true);

-- Initial Seed Categories Data
INSERT INTO categories (id, name, color, icon, is_default) VALUES
  ('cat-1', '운동', '#ff5757', 'ri-run-line', true),
  ('cat-2', '아침', '#ffde59', 'ri-sun-line', true),
  ('cat-3', '저녁', '#8c52ff', 'ri-moon-clear-line', true),
  ('cat-4', '건강', '#7ed957', 'ri-heart-pulse-line', true),
  ('cat-5', '회사', '#5271ff', 'ri-briefcase-line', true),
  ('cat-6', '학교', '#00c2cb', 'ri-building-4-line', true),
  ('cat-7', '학업', '#ff914d', 'ri-book-open-line', true),
  ('cat-8', '시험', '#ff66c4', 'ri-pencil-ruler-line', true),
  ('cat-9', '기타', '#9ca3af', 'ri-more-line', true)
ON CONFLICT (id) DO NOTHING;

-- Initial Seed Tasks Data
INSERT INTO tasks (id, category_id, name, default_setting) VALUES
  ('task-1', 'cat-1', '레그 프레스', '15회 4세트'),
  ('task-2', 'cat-1', '런닝머신 (인클라인)', '25분'),
  ('task-3', 'cat-1', '실내 사이클', '20분 인터벌'),
  ('task-4', 'cat-1', '맨몸 스쿼트', '20회 3세트'),
  ('task-5', 'cat-2', '미온수 500ml 마시기', '1회'),
  ('task-6', 'cat-2', '5분 아침 스트레칭', '5분'),
  ('task-7', 'cat-7', '영단어 50개 암기', '30분'),
  ('task-8', 'cat-4', '멀티비타민 & 유산균 섭취', '1회')
ON CONFLICT (id) DO NOTHING;

-- Initial Seed Routines Data
INSERT INTO routines (id, category_id, title, total_duration, is_ai_generated) VALUES
  ('routine-1', 'cat-1', '퇴근 후 하체 & 체지방 타격', 60, false),
  ('routine-2', 'cat-2', '상쾌한 활력 아침 루틴', 15, false)
ON CONFLICT (id) DO NOTHING;

-- Initial Seed Routine Tasks Mapping Data
INSERT INTO routine_tasks (routine_id, task_id, sequence_order, duration_mins, reps_sets) VALUES
  ('routine-1', 'task-1', 1, 20, '15회 4세트'),
  ('routine-1', 'task-4', 2, 10, '20회 3세트'),
  ('routine-1', 'task-2', 3, 15, '인클라인 걷기'),
  ('routine-1', 'task-3', 4, 15, '20분 인터벌'),
  ('routine-2', 'task-5', 1, 3, '1회'),
  ('routine-2', 'task-6', 2, 7, '5분'),
  ('routine-2', 'task-8', 3, 5, '1회')
ON CONFLICT DO NOTHING;

-- Initial Seed Completion Logs Data
INSERT INTO completion_logs (routine_id, routine_title, category_id, completed_date, duration_mins) VALUES
  ('routine-1', '퇴근 후 하체 & 체지방 타격', 'cat-1', '2026-08-01', 60),
  ('routine-2', '상쾌한 활력 아침 루틴', 'cat-2', '2026-08-01', 15),
  ('routine-2', '상쾌한 활력 아침 루틴', 'cat-2', '2026-08-02', 15)
ON CONFLICT DO NOTHING;
