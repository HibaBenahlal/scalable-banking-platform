import express, { Request, Response } from 'express';
import cors from 'cors';

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- In-memory User Repository (Simulating PostgreSQL user_db) ---
export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

let currentId = 3;
const users: User[] = [
  {
    id: 1,
    firstName: 'Hiba',
    lastName: 'Ben',
    email: 'hiba.ben@banking.com',
    password: 'password123',
  },
  {
    id: 2,
    firstName: 'Alex',
    lastName: 'Dupont',
    email: 'alex.dupont@banking.com',
    password: 'securePassword!',
  },
];

// --- Eureka Service Discovery Registry ---
const eurekaRegistry = {
  name: 'EUREKA-SERVER',
  port: 8761,
  status: 'UP',
  registeredApps: [
    {
      name: 'USER-SERVICE',
      instances: [
        {
          instanceId: 'user-service:3000',
          hostName: 'localhost',
          ipAddr: '127.0.0.1',
          status: 'UP',
          port: PORT,
          homePageUrl: `http://${HOST}:${PORT}/`,
          healthCheckUrl: `http://${HOST}:${PORT}/api/health`,
          registeredAt: new Date().toISOString(),
        },
      ],
    },
  ],
};

// --- Health Check Endpoint ---
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'UP',
    timestamp: new Date().toISOString(),
    services: {
      'eureka-server': {
        status: 'UP',
        virtualPort: 8761,
        registeredServicesCount: eurekaRegistry.registeredApps.length,
      },
      'user-service': {
        status: 'UP',
        virtualPort: 8081,
        activePort: PORT,
        database: 'in-memory (mocked postgres:user_db)',
        totalUsers: users.length,
      },
    },
  });
});

// --- Eureka Server Discovery Endpoints ---
app.get('/eureka/apps', (_req: Request, res: Response) => {
  res.json({
    applications: {
      application: eurekaRegistry.registeredApps.map((app) => ({
        name: app.name,
        instance: app.instances,
      })),
    },
  });
});

app.get('/eureka/status', (_req: Request, res: Response) => {
  res.json(eurekaRegistry);
});

// --- User Service REST API (com.banking.user_service.controller.UserController) ---
// GET /api/users
app.get('/api/users', (_req: Request, res: Response) => {
  res.json(users);
});

// GET /api/users/:id
app.get('/api/users/:id', (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const user = users.find((u) => u.id === id);
  if (!user) {
    res.status(404).json({ error: `User with id ${id} not found` });
    return;
  }
  res.json(user);
});

// POST /api/users
app.post('/api/users', (req: Request, res: Response) => {
  const { firstName, lastName, email, password } = req.body;

  if (!firstName || !lastName || !email || !password) {
    res.status(400).json({
      error: 'All fields (firstName, lastName, email, password) are required',
    });
    return;
  }

  const existing = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    res.status(400).json({
      error: `User with email '${email}' already exists`,
    });
    return;
  }

  const newUser: User = {
    id: currentId++,
    firstName: String(firstName).trim(),
    lastName: String(lastName).trim(),
    email: String(email).trim().toLowerCase(),
    password: String(password),
  };

  users.push(newUser);
  res.status(201).json(newUser);
});

// DELETE /api/users/:id
app.delete('/api/users/:id', (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  const index = users.findIndex((u) => u.id === id);
  if (index === -1) {
    res.status(404).json({ error: `User with id ${id} not found` });
    return;
  }
  const deleted = users.splice(index, 1)[0];
  res.json({ message: `User ${deleted.id} deleted successfully` });
});

// --- Web UI (Interactive Banking Platform Console) ---
app.get('/', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Scalable Banking Platform</title>
  <meta name="description" content="Microservices banking platform with Eureka discovery and User Service">
  <style>
    :root {
      --bg: #0f172a;
      --card-bg: #1e293b;
      --border: #334155;
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --primary: #3b82f6;
      --primary-hover: #2563eb;
      --success: #10b981;
      --success-bg: rgba(16, 185, 129, 0.12);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { background-color: var(--bg); color: var(--text); padding: 24px; min-height: 100vh; }
    .container { max-width: 1000px; margin: 0 auto; }
    header { margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid var(--border); }
    h1 { font-size: 26px; font-weight: 700; color: #fff; margin-bottom: 6px; }
    .subtitle { color: var(--text-muted); font-size: 14px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin-bottom: 24px; }
    .card { background: var(--card-bg); border: 1px solid var(--border); border-radius: 10px; padding: 20px; }
    .card-title { font-size: 16px; font-weight: 600; margin-bottom: 14px; display: flex; align-items: center; justify-content: space-between; }
    .badge { font-size: 11px; padding: 3px 8px; border-radius: 9999px; font-weight: 600; text-transform: uppercase; }
    .badge-success { background: var(--success-bg); color: var(--success); border: 1px solid rgba(16, 185, 129, 0.3); }
    .service-item { display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; background: rgba(15, 23, 42, 0.6); border-radius: 6px; margin-bottom: 8px; border: 1px solid rgba(255,255,255,0.05); }
    .service-info { font-size: 13px; }
    .service-name { font-weight: 600; color: #fff; }
    .service-meta { color: var(--text-muted); font-size: 11px; }
    .api-link { display: inline-block; color: var(--primary); text-decoration: none; font-size: 13px; margin: 4px 8px 4px 0; padding: 4px 10px; background: rgba(59, 130, 246, 0.1); border-radius: 4px; border: 1px solid rgba(59, 130, 246, 0.2); }
    .api-link:hover { background: rgba(59, 130, 246, 0.2); }
    form { display: flex; flex-direction: column; gap: 12px; }
    .form-group { display: flex; flex-direction: column; gap: 4px; }
    label { font-size: 12px; font-weight: 500; color: var(--text-muted); }
    input { background: #0f172a; border: 1px solid var(--border); border-radius: 6px; padding: 8px 12px; color: #fff; font-size: 13px; }
    input:focus { outline: none; border-color: var(--primary); }
    button { background: var(--primary); color: #fff; border: none; border-radius: 6px; padding: 10px 16px; font-weight: 600; cursor: pointer; font-size: 13px; transition: background 0.15s; }
    button:hover { background: var(--primary-hover); }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th { text-align: left; padding: 8px 10px; background: rgba(15, 23, 42, 0.8); color: var(--text-muted); font-weight: 500; border-bottom: 1px solid var(--border); }
    td { padding: 8px 10px; border-bottom: 1px solid rgba(51, 65, 85, 0.4); color: var(--text); }
    .delete-btn { background: transparent; color: #ef4444; padding: 4px 8px; font-size: 11px; border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 4px; }
    .delete-btn:hover { background: rgba(239, 68, 68, 0.1); }
    .status-msg { font-size: 12px; margin-top: 8px; }
    .status-error { color: #ef4444; }
    .status-success { color: var(--success); }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>Scalable Banking Platform</h1>
      <p class="subtitle">Microservices Architecture &bull; Eureka Service Discovery &bull; User Management Service</p>
    </header>

    <div class="grid">
      <!-- Microservice Discovery Status -->
      <div class="card" id="discovery-card">
        <div class="card-title">
          <span>Service Discovery (Eureka)</span>
          <span class="badge badge-success">Active</span>
        </div>
        <div class="service-item">
          <div class="service-info">
            <div class="service-name">eureka-server</div>
            <div class="service-meta">Discovery Registry (Original Port 8761)</div>
          </div>
          <span class="badge badge-success">UP</span>
        </div>
        <div class="service-item">
          <div class="service-info">
            <div class="service-name">user-service</div>
            <div class="service-meta">REST API &bull; /api/users (Original Port 8081)</div>
          </div>
          <span class="badge badge-success">UP</span>
        </div>
        <div style="margin-top: 14px;">
          <label style="display:block; margin-bottom: 6px;">Available Endpoints:</label>
          <a class="api-link" href="/api/users" target="_blank">GET /api/users</a>
          <a class="api-link" href="/eureka/apps" target="_blank">GET /eureka/apps</a>
          <a class="api-link" href="/api/health" target="_blank">GET /api/health</a>
        </div>
      </div>

      <!-- Add User Form -->
      <div class="card" id="create-user-card">
        <div class="card-title">
          <span>Create User</span>
          <span class="badge" style="background: rgba(59,130,246,0.15); color: #60a5fa;">POST /api/users</span>
        </div>
        <form id="create-user-form">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <div class="form-group">
              <label for="firstName">First Name</label>
              <input id="firstName" name="firstName" placeholder="e.g. John" required />
            </div>
            <div class="form-group">
              <label for="lastName">Last Name</label>
              <input id="lastName" name="lastName" placeholder="e.g. Doe" required />
            </div>
          </div>
          <div class="form-group">
            <label for="email">Email Address</label>
            <input id="email" name="email" type="email" placeholder="john.doe@banking.com" required />
          </div>
          <div class="form-group">
            <label for="password">Password</label>
            <input id="password" name="password" type="password" placeholder="••••••••" required />
          </div>
          <button type="submit" id="submit-user-btn">Register Bank User</button>
          <div id="form-status" class="status-msg"></div>
        </form>
      </div>
    </div>

    <!-- User Service Records -->
    <div class="card" id="users-card">
      <div class="card-title">
        <span>Registered Banking Users (<span id="user-count">0</span>)</span>
        <button onclick="loadUsers()" style="padding: 4px 10px; font-size: 11px;">Refresh</button>
      </div>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="user-rows">
          <tr><td colspan="4" style="text-align: center; color: var(--text-muted);">Loading users...</td></tr>
        </tbody>
      </table>
    </div>
  </div>

  <script>
    async function loadUsers() {
      try {
        const res = await fetch('/api/users');
        const users = await res.json();
        document.getElementById('user-count').textContent = users.length;
        const tbody = document.getElementById('user-rows');
        if (users.length === 0) {
          tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color: var(--text-muted);">No users found</td></tr>';
          return;
        }
        tbody.innerHTML = users.map(u => \`
          <tr>
            <td><strong>#\${u.id}</strong></td>
            <td>\${escapeHtml(u.firstName)} \${escapeHtml(u.lastName)}</td>
            <td>\${escapeHtml(u.email)}</td>
            <td><button class="delete-btn" onclick="deleteUser(\${u.id})">Delete</button></td>
          </tr>
        \`).join('');
      } catch (err) {
        console.error(err);
      }
    }

    async function deleteUser(id) {
      if (!confirm('Are you sure you want to delete this user?')) return;
      try {
        const res = await fetch('/api/users/' + id, { method: 'DELETE' });
        if (res.ok) {
          loadUsers();
        } else {
          const data = await res.json();
          alert(data.error || 'Failed to delete user');
        }
      } catch (err) {
        alert('Network error while deleting user');
      }
    }

    document.getElementById('create-user-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = document.getElementById('form-status');
      status.className = 'status-msg';
      status.textContent = 'Saving...';
      const formData = {
        firstName: document.getElementById('firstName').value,
        lastName: document.getElementById('lastName').value,
        email: document.getElementById('email').value,
        password: document.getElementById('password').value,
      };

      try {
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (res.ok) {
          status.className = 'status-msg status-success';
          status.textContent = 'User registered successfully!';
          document.getElementById('create-user-form').reset();
          loadUsers();
        } else {
          status.className = 'status-msg status-error';
          status.textContent = data.error || 'Failed to create user';
        }
      } catch (err) {
        status.className = 'status-msg status-error';
        status.textContent = 'Error connecting to user service';
      }
    });

    function escapeHtml(str) {
      if (!str) return '';
      return String(str).replace(/[&<>"']/g, function(m) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
      });
    }

    loadUsers();
  </script>
</body>
</html>
`);
});

app.listen(PORT, HOST, () => {
  console.log(`Scalable Banking Platform running on http://${HOST}:${PORT}`);
  console.log(`- Eureka Service Discovery: http://${HOST}:${PORT}/eureka/apps`);
  console.log(`- User Service: http://${HOST}:${PORT}/api/users`);
});
