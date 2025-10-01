const sqlite3 = require("sqlite3").verbose();

// buka database
const db = new sqlite3.Database("./backend/database.sqlite", (err) => {
  if (err) console.error("DB Error: ", err.message);
  else console.log("Connected to SQLite DB.");
});

// hapus tabel lama
db.serialize(() => {
  db.run("DROP TABLE IF EXISTS bookings");
  db.run("DROP TABLE IF EXISTS users");

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT UNIQUE,
      phone TEXT,
      password TEXT
    )
  `);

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
      status TEXT DEFAULT 'Pending',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  console.log("Database reset berhasil!");
  db.close();
});
