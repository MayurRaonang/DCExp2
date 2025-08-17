import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import {Pool} from 'pg';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// Initialize the PostgreSQL connection pool
const pool = new Pool({
    user: process.env.PG_USER,
    host: process.env.PG_HOST,
    database: process.env.PG_DATABASE,
    password: process.env.PG_PASSWORD,
    port: process.env.PG_PORT,
});

pool.connect()
  .then(() => console.log("PostgreSQL connected"))
  .catch((err) => console.error("PostgreSQL connection error:", err.message));



const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));


app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
    }
    try {
        const query = 'SELECT * FROM users WHERE username = $1 AND password = $2';
        const result = await pool.query(query, [username, password]);
        if (result.rows.length > 0) {
            res.json({ message: "Login successful", user: result.rows[0] });
        } else {
            res.status(401).json({ error: "Invalid username or password" });
        }
    } catch (err) {
        console.error("Error during login:", err);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.post('/api/register', async (req, res) => {
    const { username, password, email } = req.body;
    if (!username || !password || !email) {
        return res.status(400).json({ error: "Username, password, and email are required" });
    }
    try {
        const query = 'INSERT INTO users (username, password, email) VALUES ($1, $2, $3) RETURNING *';
        const result = await pool.query(query, [username, password, email]);
        res.status(201).json({ message: "User registered successfully", user: result.rows[0] });
    }
    catch (err) {
        console.error("Error during registration:", err);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.get('/api/blogs', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM blogs ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (err) {
        console.error("Error fetching blogs:", err);
        res.status(500).json({ error: "Internal server error" });
    }
});


app.post('/api/blogs', async (req, res) => {
    try {
        const { title, content, author } = req.body;

        if (!title || !content || !author) {
            return res.status(400).json({ error: "Title, content, and author are required" });
        }

        const query = `
            INSERT INTO blogs (title, content, author)
            VALUES ($1, $2, $3)
            RETURNING *;
        `;

        const result = await pool.query(query, [title, content, author]);

        res.status(201).json({
            message: "Blog created successfully",
            blog: result.rows[0]
        });

    } catch (err) {
        console.error("Error inserting blog:", err);
        res.status(500).json({ error: "Internal server error" });
    }
});


app.listen(3000, () => {
    console.log('Server is running on http://localhost:3000');
});