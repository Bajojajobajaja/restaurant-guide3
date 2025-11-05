// server.js — адаптированная версия для Vercel
import express from "express";
import sqlite3 from "sqlite3";
import { open } from "sqlite";
import cors from "cors";
import fs from "fs";
import path from "path";

const app = express();
app.use(express.json());
app.use(cors());

// Раздаем статические файлы
app.use(express.static('.'));

// Для Vercel используем путь в /tmp
const isVercel = process.env.VERCEL === '1';
const DB_FILE = isVercel 
  ? "/tmp/restaurant_guide.db"
  : "restaurant_guide.db";

let db;

// Функция инициализации базы данных
async function initializeDatabase() {
  try {
    // Создаем директорию если нужно
    if (isVercel) {
      const dir = path.dirname(DB_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }

    db = await open({
      filename: DB_FILE,
      driver: sqlite3.Database,
    });

    // ====== Создание таблиц ======
    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT UNIQUE NOT NULL,
        email TEXT,
        password TEXT NOT NULL,
        address TEXT
      );

      CREATE TABLE IF NOT EXISTS restaurants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        cuisine TEXT NOT NULL,
        img TEXT
      );

      CREATE TABLE IF NOT EXISTS menu_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        restaurant_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        price REAL NOT NULL,
        img TEXT,
        FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
      );

      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        total REAL NOT NULL,
        payment_method TEXT,
        date TEXT,
        status TEXT,
        comment TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        item_name TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        price REAL NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id)
      );
    `);

    console.log("✅ Таблицы проверены/созданы.");

    // ====== Проверка: если ресторанов нет, добавляем ======
    const { c } = await db.get("SELECT COUNT(*) AS c FROM restaurants");
    if (c === 0) {
      console.log("🍴 Добавляем рестораны и меню...");

      const restaurants = [
        { 
          name: "Итальянский уголок",
          cuisine: "europe",
          img: "https://media-cdn.tripadvisor.com/media/photo-s/16/c3/41/61/caption.jpg",
          menu: [
            { name: "Пицца Маргарита", price: 550, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQqymes3gwI6_sJWAr4IcKSLNwJKa6swhlj2g&s" },
            { name: "Паста Карбонара", price: 620, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQjA97bQHjHAUGFT46evtuhLTiD-dz-Hp_ugQ&s" },
            { name: "Ризотто с грибами", price: 580, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQdvCmPT8DeVGowcSxCSW5fQL9aDYeZwmQN3Q&s" },
            { name: "Тирамису", price: 390, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSxeN3r1iUadkvtU4fap9Am0LOm40EI_qQWkQ&s" }
          ]
        },
        { 
          name: "Парижанка",
          cuisine: "europe",
          img: "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=600",
          menu: [
            { name: "Круассан с лососем", price: 450, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRThcvQ9cSQ0h9OIk86BgYRqfH1R7_yAqwmrA&s" },
            { name: "Французский суп", price: 580, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTvVLoSCdo4mzIimiGoBsa0CfwfJzhXiXxTnQ&s" },
            { name: "Утиная ножка конфи", price: 890, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQKSY8haqXr1_udHftWFy5qZsVWu9FrdvvArw&s" },
            { name: "Крем-брюле", price: 320, img: "https://foodmood.ru/upload/iblock/75c/75c92a5ff5727a9b50daecfee7cc3a38.jpeg" }
          ]
        },
        { 
          name: "Токийский дракон",
          cuisine: "asian",
          img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQVRdmCHnCKFBjEPRW9lKfpUXEUwIstQJ5tfQ&s",
          menu: [
            { name: "Суши Филадельфия", price: 720, img: "https://sushiwok.ru/img/d8f116c4ad734759f875095afcfa30c6" },
            { name: "Рамен с говядиной", price: 650, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTEPe2wP8P4FMhXoYldbn6L-tZm7ZVRHuxU-A&s" },
            { name: "Темпура с креветками", price: 580, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTf1NpYkZCWPpmwQTUzqmPvmAK1UXicABv47g&s" },
            { name: "Мисо суп", price: 280, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT955CwlEqgypVq_gMX_TiH8d913ZSLGPlyvg&s" }
          ]
        },
        { 
          name: "Пекинская утка",
          cuisine: "asian",
          img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTmyPCubxe8wWgS5cpOP2g_qX5w-4D01J2KMQ&s",
          menu: [
            { name: "Утка по-пекински", price: 1200, img: "https://images.gastronom.ru/BMRz0pbRFrJxGgKAYhE47eSQcSLc-Qmfii2q8o2oEi4/pr:recipe-cover-image/g:ce/rs:auto:0:0:0/L2Ntcy9hbGwtaW1hZ2VzL2MzMDFhODgzLTUwNjYtNGYzZi1iNmVlLTQ4MzU1OTAxZWUwMS5qcGc.webp" },
            { name: "Курица кунг-пао", price: 590, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTj72hJnv-AOflr84aZUdwhZC9Z8cnjuj3kpA&s" },
            { name: "Димсамы с креветками", price: 480, img: "https://cdn.food.ru/unsigned/fit/640/480/ce/0/czM6Ly9tZWRpYS9waWN0dXJlcy9yZWNpcGVzLzQ5NjQ3L2NvdmVycy84ZkpldlcuanBlZw.jpg" },
            { name: "Лапша удон с овощами", price: 420, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRs5PLe5Jz084nHs_EpazMIRjs3zMu0IfKvAg&s" }
          ]
        },
        { 
          name: "Уютная чашка",
          cuisine: "cafe",
          img: "https://realkorea.ru/upload/medialibrary/a9c/7hn0xojts0f5je9tjhs19yitohf3mzl0/gorshcok_r1.jpg",
          menu: [
            { name: "Капучино", price: 280, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS9bJZWMgOimnfGmDAjYUU2WFYP32W3SRPo_g&s" },
            { name: "Чизкейк Нью-Йорк", price: 350, img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRnfFvE7DNDLxwwc_3uDFgLUcx85WR_svgojQ&s" },
            { name: "Сэндвич с индейкой", price: 420, img: "https://images.gastronom.ru/UkY4hJATUJpFTsm3f1yoFzzSl6GPl5_DTDg4dPqXp_A/pr:recipe-cover-image/g:ce/rs:auto:0:0:0/L2Ntcy9hbGwtaW1hZ2VzLzY3Mjc3NTUzLTUxYjUtNDQzNS1iNDM3LTllNDY0MDAxZTVmMy5qcGc.webp" },
            { name: "Фирменный латте", price: 320, img: "https://www.shutterstock.com/image-photo/tasty-latte-macchiato-glass-isolated-600nw-2581325767.jpg" }
          ]
        }
      ];

      for (const rest of restaurants) {
        const { lastID } = await db.run(
          "INSERT INTO restaurants (name, cuisine, img) VALUES (?, ?, ?)",
          [rest.name, rest.cuisine, rest.img]
        );

        for (const item of rest.menu) {
          await db.run(
            "INSERT INTO menu_items (restaurant_id, name, price, img) VALUES (?, ?, ?, ?)",
            [lastID, item.name, item.price, item.img]
          );
        }
      }

      console.log("✅ Рестораны и меню добавлены!");
    }
  } catch (error) {
    console.error("❌ Ошибка инициализации БД:", error);
  }
}

// Инициализируем базу данных при запуске
initializeDatabase();

// ====== API ======
app.get("/api/restaurants", async (_, res) => {
  try {
    const data = await db.all("SELECT * FROM restaurants");
    res.json(data);
  } catch (error) {
    console.error("Ошибка получения ресторанов:", error);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

app.get("/api/restaurants/:id/menu", async (req, res) => {
  try {
    const data = await db.all("SELECT * FROM menu_items WHERE restaurant_id = ?", [req.params.id]);
    res.json(data);
  } catch (error) {
    console.error("Ошибка получения меню:", error);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

app.post("/api/register", async (req, res) => {
  const { name, phone, email, password, address } = req.body;
  try {
    await db.run("INSERT INTO users (name, phone, email, password, address) VALUES (?, ?, ?, ?, ?)",
      [name, phone, email, password, address]);
    res.json({ success: true });
  } catch (err) {
    console.error("Ошибка регистрации:", err);
    res.status(400).json({ error: "Пользователь уже существует" });
  }
});

app.post("/api/login", async (req, res) => {
  const { phone, password } = req.body;
  try {
    const user = await db.get("SELECT * FROM users WHERE phone = ? AND password = ?", [phone, password]);
    if (user) res.json(user);
    else res.status(401).json({ error: "Неверный телефон или пароль" });
  } catch (error) {
    console.error("Ошибка входа:", error);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

app.post("/api/orders", async (req, res) => {
  try {
    const { user_id, total, payment_method, items, comment } = req.body;
    if (!user_id || !total || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Некорректные данные заказа" });
    }

    const date = new Date().toLocaleString("ru-RU");
    const result = await db.run(
      "INSERT INTO orders (user_id, total, payment_method, date, status, comment) VALUES (?, ?, ?, ?, ?, ?)",
      [user_id, total, payment_method, date, "confirmed", comment || ""]
    );
    const orderId = result.lastID;

    // Сохраняем позиции заказа
    for (const item of items) {
      await db.run(
        "INSERT INTO order_items (order_id, item_name, quantity, price) VALUES (?, ?, ?, ?)",
        [orderId, item.name, item.qty, item.price]
      );
    }

    console.log(`✅ Новый заказ №${orderId} от пользователя ${user_id} на сумму ${total} ₽`);
    res.json({ success: true, orderId });
  } catch (err) {
    console.error("❌ Ошибка при создании заказа:", err);
    res.status(500).json({ error: "Ошибка сервера при создании заказа" });
  }
});

// Главная страница
app.get("/", (req, res) => {
  res.sendFile(path.join(process.cwd(), 'index.html'));
});

// Обработчик для Vercel
export default app;

// Локальный запуск
if (!isVercel) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
  });
}