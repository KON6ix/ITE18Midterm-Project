const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'students.json');

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Helper to read/write JSON file
function readStudents() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw || '[]');
  } catch (e) {
    return [];
  }
}
function writeStudents(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// GET /students -> return all students
app.get('/students', (req, res) => {
  const students = readStudents();
  // optional query params: ?q=searchterm&gender=Male
  const { q, gender, program } = req.query;
  let result = students;
  if (q) {
    const qq = q.toLowerCase();
    result = result.filter(s =>
      (s.fullName || '').toLowerCase().includes(qq) ||
      (s.studentId || '').toLowerCase().includes(qq) ||
      (s.program || '').toLowerCase().includes(qq)
    );
  }
  if (gender) {
    result = result.filter(s => (s.gender || '').toLowerCase() === gender.toLowerCase());
  }
  if (program) {
    result = result.filter(s => (s.program || '').toLowerCase() === program.toLowerCase());
  }
  res.json(result);
});

// POST /students -> add a student
app.post('/students', (req, res) => {
  const { studentId, fullName, gender, gmail, program, yearLevel, university } = req.body;

  // Basic validation
  if (!studentId || !fullName || !gmail) {
    return res.status(400).json({ error: 'studentId, fullName and gmail are required.' });
  }
  // email simple check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(gmail)) {
    return res.status(400).json({ error: 'Invalid email format.' });
  }
  const students = readStudents();
  // prevent duplicate studentId
  if (students.find(s => s.studentId === studentId)) {
    return res.status(400).json({ error: 'Student with this ID already exists.' });
  }

  const newStudent = {
    id: uuidv4(),
    studentId,
    fullName,
    gender,
    gmail,
    program,
    yearLevel,
    university,
    createdAt: new Date().toISOString()
  };
  students.push(newStudent);
  writeStudents(students);
  res.status(201).json(newStudent);
});

// DELETE /students/:id -> delete (optional)
app.delete('/students/:id', (req, res) => {
  const id = req.params.id;
  const students = readStudents();
  const idx = students.findIndex(s => s.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Student not found' });
  }
  const removed = students.splice(idx, 1)[0];
  writeStudents(students);
  res.json({ success: true, removed });
});

// serve static client if deployed together
app.use('/', express.static(path.join(__dirname, '..', 'client')));

app.listen(PORT, () => {
  console.log(`SIMS server running on port ${PORT}`);
});
