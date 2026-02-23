import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const db = new Database("academic_assistant.db");

// Initialize Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    name TEXT,
    grade TEXT DEFAULT '10',
    academic_year TEXT DEFAULT '2026-2027',
    xp INTEGER DEFAULT 10,
    last_active DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE,
    code TEXT
  );

  CREATE TABLE IF NOT EXISTS chapters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER,
    name TEXT,
    order_index INTEGER,
    weightage INTEGER DEFAULT 0,
    FOREIGN KEY(subject_id) REFERENCES subjects(id)
  );

  CREATE TABLE IF NOT EXISTS resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    chapter_id INTEGER,
    type TEXT, -- 'note', 'resource', 'file'
    title TEXT,
    content TEXT,
    file_path TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(chapter_id) REFERENCES chapters(id)
  );

  CREATE TABLE IF NOT EXISTS targets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    target_date DATE,
    description TEXT,
    is_completed INTEGER DEFAULT 0,
    type TEXT, -- 'daily', 'calendar'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS weekly_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    week_start DATE,
    questions_uploaded INTEGER DEFAULT 0,
    test_score INTEGER,
    test_completed INTEGER DEFAULT 0,
    quiz_questions_added INTEGER DEFAULT 0,
    quiz_completed INTEGER DEFAULT 0,
    quiz_score INTEGER,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    subject_id INTEGER,
    text TEXT,
    image_url TEXT,
    difficulty TEXT CHECK(difficulty IN ('Easy', 'Medium', 'Hard')),
    solution TEXT,
    is_mcq INTEGER DEFAULT 0,
    options TEXT, -- JSON array
    correct_answer TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(subject_id) REFERENCES subjects(id)
  );

  CREATE TABLE IF NOT EXISTS chat_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    role TEXT,
    content TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// Seed initial subjects if empty
const subjectsCount = db.prepare("SELECT COUNT(*) as count FROM subjects").get() as { count: number };
if (subjectsCount.count === 0) {
  const insertSubject = db.prepare("INSERT INTO subjects (name, code) VALUES (?, ?)");
  const insertChapter = db.prepare("INSERT INTO chapters (subject_id, name, order_index, weightage) VALUES (?, ?, ?, ?)");
  
  const coreSubjects = [
    { name: "Mathematics", code: "041", chapters: ["Real Numbers", "Polynomials", "Pair of Linear Equations in Two Variables", "Quadratic Equations", "Arithmetic Progressions", "Triangles", "Coordinate Geometry", "Introduction to Trigonometry", "Some Applications of Trigonometry", "Circles", "Areas Related to Circles", "Surface Areas and Volumes", "Statistics", "Probability"] },
    { name: "Science", code: "086", chapters: ["Chemical Reactions and Equations", "Acids, Bases and Salts", "Metals and Non-metals", "Carbon and its Compounds", "Life Processes", "Control and Coordination", "How do Organisms Reproduce?", "Heredity", "Light – Reflection and Refraction", "The Human Eye and the Colourful World", "Electricity", "Magnetic Effects of Electric Current", "Our Environment"] },
    { name: "English", code: "184", chapters: ["A Letter to God", "Nelson Mandela: Long Walk to Freedom", "Two Stories about Flying", "From the Diary of Anne Frank", "Glimpses of India", "Mijbil the Otter", "Madam Rides the Bus", "The Sermon at Benares", "The Proposal", "Dust of Snow (Poem)", "Fire and Ice (Poem)", "A Tiger in the Zoo (Poem)", "How to Tell Wild Animals (Poem)", "The Ball Poem (Poem)", "Amanda! (Poem)", "The Trees (Poem)", "Fog (Poem)", "The Tale of Custard the Dragon (Poem)", "For Anne Gregory (Poem)"] },
    { name: "Social Science", code: "087", chapters: ["The Rise of Nationalism in Europe", "Nationalism in India", "The Making of a Global World", "The Age of Industrialization", "Print Culture and the Modern World", "Resources and Development", "Forest and Wildlife Resources", "Water Resources", "Agriculture", "Minerals and Energy Resources", "Manufacturing Industries", "Lifelines of National Economy", "Power Sharing", "Federalism", "Gender, Religion and Caste", "Political Parties", "Outcomes of Democracy", "Development", "Sectors of the Indian Economy", "Money and Credit", "Globalisation and the Indian Economy", "Consumer Rights"] },
    { name: "Sanskrit", code: "122", chapters: ["Shuchiparyavaranam", "Buddhirbalvati Sada", "Shishulalanam", "Janani Tulyavatsala", "Subhashitani", "Sauhardam Prakriteh Shobha", "Vichitrah Sakshi", "Suktayah", "Pranebhyopi Priyah Suhrid", "Anyoktayah"] }
  ];

  coreSubjects.forEach(s => {
    const result = insertSubject.run(s.name, s.code);
    const subjectId = result.lastInsertRowid;
    s.chapters.forEach((ch, idx) => {
      insertChapter.run(subjectId, ch, idx + 1, Math.floor(Math.random() * 10) + 5);
    });
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- Auth Middleware (Auto-login default user) ---
  let currentUser: any = db.prepare("SELECT * FROM users LIMIT 1").get();
  if (!currentUser) {
    const result = db.prepare("INSERT INTO users (username, password, name, xp) VALUES (?, ?, ?, ?)").run('student', 'password', 'Student', 100);
    currentUser = db.prepare("SELECT * FROM users WHERE id = ?").get(result.lastInsertRowid);
  }

  // --- Auth Routes (Kept for compatibility but mostly unused) ---
  app.post("/api/auth/register", (req, res) => {
    res.json(currentUser);
  });

  app.post("/api/auth/login", (req, res) => {
    res.json(currentUser);
  });

  app.post("/api/auth/logout", (req, res) => {
    res.json({ success: true });
  });

  app.get("/api/auth/me", (req, res) => {
    // Always return the default user
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(currentUser.id);
    res.json(user);
  });

  // --- Profile & Stats ---
  app.get("/api/profile/stats", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const totalQuestions = db.prepare("SELECT COUNT(*) as count FROM questions WHERE user_id = ?").get(currentUser.id) as { count: number };
    const hardQuestions = db.prepare("SELECT COUNT(*) as count FROM questions WHERE user_id = ? AND difficulty = 'Hard'").get(currentUser.id) as { count: number };
    const chatInteractions = db.prepare("SELECT COUNT(*) as count FROM chat_history WHERE user_id = ? AND role = 'user'").get(currentUser.id) as { count: number };
    
    // Refresh user from DB to get latest XP
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(currentUser.id) as any;
    currentUser.xp = user.xp;

    res.json({
      solved: totalQuestions.count,
      hard: hardQuestions.count,
      interactions: chatInteractions.count,
      xp: user.xp
    });
  });

  app.post("/api/profile", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const { name, grade, academic_year } = req.body;
    db.prepare("UPDATE users SET name = ?, grade = ?, academic_year = ? WHERE id = ?")
      .run(name, grade, academic_year, currentUser.id);
    res.json({ success: true });
  });

  // --- Subjects & Chapters ---
  app.get("/api/subjects", (req, res) => {
    const subjects = db.prepare("SELECT * FROM subjects").all();
    res.json(subjects);
  });

  app.post("/api/subjects", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const { name, code } = req.body;
    db.prepare("INSERT INTO subjects (name, code) VALUES (?, ?)").run(name, code || name.substring(0, 3).toUpperCase());
    res.json({ success: true });
  });

  app.delete("/api/subjects/:id", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    db.prepare("DELETE FROM subjects WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/chapters/:id", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    db.prepare("DELETE FROM chapters WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/subjects/:id/chapters", (req, res) => {
    const chapters = db.prepare("SELECT * FROM chapters WHERE subject_id = ? ORDER BY order_index").all(req.params.id);
    res.json(chapters);
  });

  app.post("/api/subjects/:id/chapters", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const { name, order_index, weightage } = req.body;
    const result = db.prepare(`
      INSERT INTO chapters (subject_id, name, order_index, weightage)
      VALUES (?, ?, ?, ?)
    `).run(req.params.id, name, order_index, weightage || 0);
    res.json({ id: result.lastInsertRowid });
  });

  // --- Resources & Chapters ---
  app.get("/api/chapters/:id/resources", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const resources = db.prepare("SELECT * FROM resources WHERE chapter_id = ? AND user_id = ?").all(req.params.id, currentUser.id);
    res.json(resources);
  });

  app.post("/api/chapters/:id/resources", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const { type, title, content, file_path } = req.body;
    db.prepare("INSERT INTO resources (user_id, chapter_id, type, title, content, file_path) VALUES (?, ?, ?, ?, ?, ?)")
      .run(currentUser.id, req.params.id, type, title, content, file_path);
    
    // Gain XP
    db.prepare("UPDATE users SET xp = xp + 5 WHERE id = ?").run(currentUser.id);
    
    res.json({ success: true });
  });

  // --- Targets ---
  app.delete("/api/chapters/:chapterId/resources/:id", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    db.prepare("DELETE FROM resources WHERE id = ? AND user_id = ?").run(req.params.id, currentUser.id);
    res.json({ success: true });
  });

  app.get("/api/targets", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const targets = db.prepare("SELECT * FROM targets WHERE user_id = ? ORDER BY target_date ASC").all(currentUser.id);
    res.json(targets);
  });

  app.post("/api/targets", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const { target_date, description, type } = req.body;
    db.prepare("INSERT INTO targets (user_id, target_date, description, type) VALUES (?, ?, ?, ?)")
      .run(currentUser.id, target_date, description, type);
    res.json({ success: true });
  });

  app.delete("/api/targets/:id", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    db.prepare("DELETE FROM targets WHERE id = ? AND user_id = ?").run(req.params.id, currentUser.id);
    res.json({ success: true });
  });

  app.put("/api/targets/:id", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const { is_completed } = req.body;
    db.prepare("UPDATE targets SET is_completed = ? WHERE id = ? AND user_id = ?").run(is_completed, req.params.id, currentUser.id);
    
    if (is_completed) {
      db.prepare("UPDATE users SET xp = xp + 10 WHERE id = ?").run(currentUser.id);
      
      // Check if all targets for today are completed
      const target = db.prepare("SELECT target_date FROM targets WHERE id = ?").get(req.params.id) as { target_date: string };
      const allTargets = db.prepare("SELECT is_completed FROM targets WHERE user_id = ? AND target_date = ?").all(currentUser.id, target.target_date) as { is_completed: number }[];
      const allDone = allTargets.every(t => t.is_completed === 1);
      
      if (allDone) {
        // Bonus XP for 100% completion
        db.prepare("UPDATE users SET xp = xp + 50 WHERE id = ?").run(currentUser.id);
      }
    }
    res.json({ success: true });
  });

  // --- Weekly Progress ---
  app.get("/api/weekly-progress", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(now.setDate(diff)).toISOString().split('T')[0];

    let progress = db.prepare("SELECT * FROM weekly_progress WHERE user_id = ? AND week_start = ?").get(currentUser.id, monday);
    if (!progress) {
      db.prepare("INSERT INTO weekly_progress (user_id, week_start) VALUES (?, ?)").run(currentUser.id, monday);
      progress = db.prepare("SELECT * FROM weekly_progress WHERE user_id = ? AND week_start = ?").get(currentUser.id, monday);
    }
    res.json(progress);
  });

  // --- Question Bank ---
  app.get("/api/questions", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const { difficulty, subject_id } = req.query;
    let query = "SELECT q.*, s.name as subject_name FROM questions q JOIN subjects s ON q.subject_id = s.id WHERE q.user_id = ?";
    const params = [currentUser.id];
    
    if (difficulty) {
      query += " AND q.difficulty = ?";
      params.push(difficulty);
    }
    if (subject_id) {
      query += " AND q.subject_id = ?";
      params.push(subject_id);
    }
    
    query += " ORDER BY q.created_at DESC";
    const questions = db.prepare(query).all(...params);
    res.json(questions);
  });

  app.post("/api/questions", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const { text, image_url, difficulty, subject_id, solution, is_mcq, options, correct_answer } = req.body;
    db.prepare(`
      INSERT INTO questions (user_id, subject_id, text, image_url, difficulty, solution, is_mcq, options, correct_answer)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(currentUser.id, subject_id, text, image_url, difficulty, solution, is_mcq ? 1 : 0, options ? JSON.stringify(options) : null, correct_answer);
    
    // Gain XP
    db.prepare("UPDATE users SET xp = xp + 5 WHERE id = ?").run(currentUser.id);
    
    // Update weekly progress
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(now.setDate(diff)).toISOString().split('T')[0];
    if (is_mcq) {
      db.prepare("UPDATE weekly_progress SET quiz_questions_added = quiz_questions_added + 1 WHERE user_id = ? AND week_start = ?")
        .run(currentUser.id, monday);
    } else {
      db.prepare("UPDATE weekly_progress SET questions_uploaded = questions_uploaded + 1 WHERE user_id = ? AND week_start = ?")
        .run(currentUser.id, monday);
    }

    res.json({ success: true });
  });

  app.post("/api/weekly-progress/quiz", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const { score } = req.body;
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(now.setDate(diff)).toISOString().split('T')[0];

    db.prepare(`
      UPDATE weekly_progress 
      SET quiz_completed = 1, quiz_score = ? 
      WHERE user_id = ? AND week_start = ?
    `).run(score, currentUser.id, monday);

    // Bonus XP for completing quiz
    db.prepare("UPDATE users SET xp = xp + ? WHERE id = ?").run(score * 10, currentUser.id);

    res.json({ success: true });
  });

  app.delete("/api/questions/:id", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    db.prepare("DELETE FROM questions WHERE id = ? AND user_id = ?").run(req.params.id, currentUser.id);
    res.json({ success: true });
  });

  app.put("/api/questions/:id/solution", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const { solution } = req.body;
    db.prepare("UPDATE questions SET solution = ? WHERE id = ? AND user_id = ?").run(solution, req.params.id, currentUser.id);
    res.json({ success: true });
  });

  app.get("/api/quiz-questions", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(now.setDate(diff)).toISOString().split('T')[0];
    const nextMonday = new Date(now.setDate(diff + 7)).toISOString().split('T')[0];

    const questions = db.prepare(`
      SELECT * FROM questions 
      WHERE user_id = ? AND is_mcq = 1 
      AND created_at >= ? AND created_at < ?
      ORDER BY created_at ASC 
      LIMIT 10
    `).all(currentUser.id, monday, nextMonday);
    res.json(questions);
  });

  app.get("/api/past-quizzes", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const quizzes = db.prepare(`
      SELECT * FROM weekly_progress 
      WHERE user_id = ? AND quiz_completed = 1 
      ORDER BY week_start DESC
    `).all(currentUser.id);
    res.json(quizzes);
  });

  app.delete("/api/past-quizzes/:id", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const { id } = req.params;
    db.prepare("DELETE FROM weekly_progress WHERE id = ? AND user_id = ?").run(id, currentUser.id);
    res.json({ success: true });
  });

  // --- Chat History ---
  app.get("/api/chat", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const history = db.prepare("SELECT * FROM chat_history WHERE user_id = ? ORDER BY created_at ASC").all(currentUser.id);
    res.json(history);
  });

  app.post("/api/chat", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const { role, content } = req.body;
    
    if (role === 'user') {
      const user = db.prepare("SELECT xp FROM users WHERE id = ?").get(currentUser.id) as any;
      if (user.xp < 2) {
        return res.status(403).json({ error: "Not enough XP for AI chat. Solve more questions!" });
      }
      db.prepare("UPDATE users SET xp = xp - 2 WHERE id = ?").run(currentUser.id);
    }

    db.prepare("INSERT INTO chat_history (user_id, role, content) VALUES (?, ?, ?)").run(currentUser.id, role, content);
    res.json({ success: true });
  });

  // --- AI Analysis ---
  app.get("/api/ai-analysis", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    
    const analysis = db.prepare(`
      SELECT s.name as subject, c.name as chapter, COUNT(r.id) as resource_count
      FROM subjects s
      JOIN chapters c ON s.id = c.subject_id
      LEFT JOIN resources r ON c.id = r.chapter_id AND r.user_id = ?
      GROUP BY s.id, c.id
    `).all(currentUser.id);
    
    res.json(analysis);
  });

  app.post("/api/restart", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    
    const userId = currentUser.id;
    
    db.transaction(() => {
      db.prepare("DELETE FROM resources WHERE user_id = ?").run(userId);
      db.prepare("DELETE FROM targets WHERE user_id = ?").run(userId);
      db.prepare("DELETE FROM weekly_progress WHERE user_id = ?").run(userId);
      db.prepare("DELETE FROM questions WHERE user_id = ?").run(userId);
      db.prepare("DELETE FROM chat_history WHERE user_id = ?").run(userId);
      db.prepare("UPDATE users SET xp = 100, name = 'Student', grade = '10', academic_year = '2026-2027' WHERE id = ?").run(userId);
    })();
    
    res.json({ success: true });
  });

  // --- Tackle the Hard ---
  app.get("/api/tackle-hard", (req, res) => {
    if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
    const questions = db.prepare(`
      SELECT q.*, s.name as subject_name 
      FROM questions q 
      JOIN subjects s ON q.subject_id = s.id 
      WHERE q.difficulty = 'Hard' AND q.user_id = ?
      ORDER BY RANDOM()
    `).all(currentUser.id);
    res.json(questions);
  });

  // Catch-all for missing API routes to prevent returning HTML
  app.all("/api/*", (req, res) => {
    res.status(404).json({ error: `API route ${req.method} ${req.url} not found` });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
