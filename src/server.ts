import express, { Request, Response } from 'express';
import cors from 'cors';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { pool } from './db';

const app = express();
app.use(cors());
app.use(express.json());

interface EmployeeRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  salary: number;
}

// READ ALL
app.get('/api/employees', async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.query<EmployeeRow[]>('SELECT * FROM employees ORDER BY id DESC');
    res.json(rows);
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ errors: [err.message || 'Failed to fetch employees'] });
  }
});


// CREATE
app.post('/api/employees', async (req: Request, res: Response) => {
  const { name, email, salary } = req.body;
  try {
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO employees (name, email, salary) VALUES (?, ?, ?)',
      [name, email, salary]
    );
    res.status(201).json({ id: result.insertId, name, email, salary });
  } catch (err: any) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ errors: ['Email already exists'] });
      return;
    }
    res.status(500).json({ errors: ['Database error'] });
  }
});

// UPDATE
app.put('/api/employees/:id', async (req: Request, res: Response) => {
  const { name, email, salary } = req.body;
  const { id } = req.params;
  try {
    await pool.query(
      'UPDATE employees SET name = ?, email = ?, salary = ? WHERE id = ?',
      [name, email, salary, id]
    );
    res.json({ id: Number(id), name, email, salary });
  } catch (err: any) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ errors: ['Email already exists'] });
      return;
    }
    res.status(500).json({ errors: ['Database error'] });
  }
});

// DELETE
app.delete('/api/employees/:id', async (req: Request, res: Response) => {
  try {
    await pool.query('DELETE FROM employees WHERE id = ?', [req.params.id]);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ errors: ['Failed to delete employee'] });
  }
});

// app.listen(5000, () => {
//   console.log('Server running on http://localhost:5000');
// });

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS employees (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      salary DECIMAL(10, 2) NOT NULL
    )
  `);
  console.log('Aiven MySQL connected & employees table ready!');
}

initDB()
  .then(() => {
    app.listen(5000, () => {
      console.log('Server running on http://localhost:5000');
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
  });
