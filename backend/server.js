const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const bodyParser = require("body-parser");

const app = express();
const PORT = 5000;
const SECRET_KEY = "supersecret"; // ganti kalau production

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Database
const db = new sqlite3.Database("./backend/database.sqlite", (err) => {
  if (err) console.error("DB Error: ", err.message);
  else console.log("Connected to SQLite DB.");
});

// BUAT TABEL USERS
db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    phone TEXT,
    password TEXT
  )
`);

// BUAT TABEL BOOKINGS
db.run(`
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    name TEXT,
    email TEXT,
    phone TEXT,
    service TEXT,
    date TEXT,
    location TEXT,
    price TEXT,
    notes TEXT,
    status TEXT DEFAULT 'Pending',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

// Middleware cek token
function authenticateToken(req, res, next) {
  const token = req.headers["authorization"];
  if (!token) return res.sendStatus(403);

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
}

// REGISTER
app.post("/api/register", (req, res) => {
  const { name, email, phone, password } = req.body;
  const hashedPassword = bcrypt.hashSync(password, 10);

  db.run(
    "INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)",
    [name, email, phone, hashedPassword],
    function (err) {
      if (err) return res.status(400).json({ error: err.message });
      res.json({ id: this.lastID, name, email });
    }
  );
});

// LOGIN
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(400).json({ error: "Invalid credentials" });
    }
    const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY, {
      expiresIn: "1h",
    });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  });
});

// CREATE BOOKING
app.post("/api/bookings", authenticateToken, (req, res) => {
  const { name, email, phone, service, date, location, price, notes } = req.body;

  db.run(
    "INSERT INTO bookings (user_id, name, email, phone, service, date, location, price, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [req.user.id, name, email, phone, service, date, location, price, notes],
    function (err) {
      if (err) return res.status(400).json({ error: err.message });
      res.json({ id: this.lastID }); // gunakan id biar cocok dengan frontend
    }
  );
});

// GET LIST BOOKINGS user
app.get("/api/bookings", authenticateToken, (req, res) => {
  db.all("SELECT * FROM bookings WHERE user_id = ?", [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// GET DETAIL BOOKING
app.get("/api/bookings/:id", authenticateToken, (req, res) => {
  const bookingId = req.params.id;
  db.get(
    "SELECT * FROM bookings WHERE id = ? AND user_id = ?",
    [bookingId, req.user.id],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!row) return res.status(404).json({ error: "Booking not found" });
      res.json(row);
    }
  );
});

// CANCEL BOOKING
app.put("/api/bookings/:id/cancel", authenticateToken, (req, res) => {
  const bookingId = req.params.id;
  db.run(
    "UPDATE bookings SET status = 'Cancelled' WHERE id = ? AND user_id = ?",
    [bookingId, req.user.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: "Booking not found" });
      res.json({ id: bookingId, status: "Cancelled" });
    }
  );
});

// DELETE BOOKING
app.delete("/api/bookings/:id", authenticateToken, (req, res) => {
  const bookingId = req.params.id;
  db.run(
    "DELETE FROM bookings WHERE id = ? AND user_id = ?",
    [bookingId, req.user.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: "Booking not found" });
      res.json({ message: `Booking ${bookingId} berhasil dihapus` });
    }
  );
});

// START SERVER
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
