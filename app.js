const express = require("express");
const pool = require("./db");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

// --- Базовые маршруты ---
app.get("/", (req, res) => {
  res.send("Express работает! Сервис доставки еды.");
});

app.get("/api/info", (req, res) => {
  res.json({
    application: "Food Delivery API",
    technology: "Node.js + Express",
    database: "PostgreSQL",
    entity: "Dishes",
  });
});

app.post("/api/test", (req, res) => {
  res.json({ message: "Данные получены", data: req.body });
});

// --- Проверка БД ---
app.get("/api/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS current_time");
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка подключения к базе данных" });
  }
});

// --- CRUD ---

// GET все
app.get("/api/dishes", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT "Id","Name","Category","Price","IsAvailable","CreatedAt","Description"
       FROM "Dishes" ORDER BY "Id"`
    );
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка получения блюд" });
  }
});

// GET поиск (ВАЖНО: до /:id)
app.get("/api/dishes/search", async (req, res) => {
  try {
    const name = req.query.name || "";
    const result = await pool.query(
      `SELECT * FROM "Dishes" WHERE "Name" ILIKE $1 ORDER BY "Id"`,
      [`%${name}%`]
    );
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка поиска" });
  }
});

// GET по id
app.get("/api/dishes/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const result = await pool.query(
      `SELECT * FROM "Dishes" WHERE "Id" = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Блюдо не найдено" });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка получения блюда" });
  }
});

// POST создать
app.post("/api/dishes", async (req, res) => {
  try {
    const { name, category, price, isAvailable, description } = req.body;

    if (!name || !category || price === undefined || isAvailable === undefined) {
      return res.status(400).json({ error: "Некорректные данные блюда" });
    }

    const result = await pool.query(
      `INSERT INTO "Dishes" ("Name","Category","Price","IsAvailable","Description")
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [name, category, price, isAvailable, description]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка создания блюда" });
  }
});

// PUT изменить
app.put("/api/dishes/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, category, price, isAvailable, description } = req.body;

    const result = await pool.query(
      `UPDATE "Dishes"
       SET "Name"=$1,"Category"=$2,"Price"=$3,"IsAvailable"=$4,"Description"=$5
       WHERE "Id"=$6 RETURNING *`,
      [name, category, price, isAvailable, description, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Блюдо не найдено" });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка изменения блюда" });
  }
});

// DELETE удалить
app.delete("/api/dishes/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const result = await pool.query(
      `DELETE FROM "Dishes" WHERE "Id"=$1 RETURNING *`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Блюдо не найдено" });
    }
    res.json({ message: "Блюдо удалено", dish: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка удаления блюда" });
  }
});

// --- 404 в конце ---
app.use((req, res) => {
  res.status(404).json({ error: "Маршрут не найден" });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Server started on port ${port}`);
});