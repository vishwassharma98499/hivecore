# Local Development Guide - No Azure Required

This is a simplified version for local testing without Azure AD. Perfect for development and testing!

## 🚀 Quick Start (5 Minutes)

### 1. Backend Setup

```bash
cd backend-local

# Create virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run backend
python main.py
```

You'll see:
```
🚀 Mock SSO Backend - Local Development Mode
Test Credentials:
  📧 demo@example.com / password123 (User)
  👑 admin@example.com / admin123 (Admin)
API running at: http://localhost:8000
```

### 2. Frontend Setup

Open a NEW terminal:

```bash
cd frontend-local

# Install dependencies
npm install

# Run frontend
npm start
```

Browser opens automatically at `http://localhost:3000`

### 3. Test It!

**Option 1: Quick Login**
1. Click "Show Test Users"
2. Click "Quick Login" for Demo or Admin user
3. Explore the dashboard!

**Option 2: Manual Login**
- Email: `demo@example.com`
- Password: `password123`

OR

- Email: `admin@example.com`
- Password: `admin123`

## 👥 Test Users

### Demo User (Regular User)
- **Email:** demo@example.com
- **Password:** password123
- **Access:** Profile, Protected Data

### Admin User (Full Access)
- **Email:** admin@example.com  
- **Password:** admin123
- **Access:** Profile, Protected Data, Admin Panel, User Management

## 🎯 Features You Can Test

### All Users Can:
- ✅ Login with email/password
- ✅ View their profile
- ✅ Access protected API endpoints
- ✅ See real-time data from backend
- ✅ Logout

### Admin Users Can Also:
- ✅ Access admin-only API endpoints
- ✅ View admin panel with statistics
- ✅ See list of all users
- ✅ View active sessions count

## 📊 Dashboard Features

### Profile Tab
- User information card with avatar
- Account statistics
- Role badges
- User ID and email

### Data Tab
- Protected resource data
- API examples with status
- Refresh functionality
- JSON data display

### Admin Tab (Admin Only)
- Admin statistics
- User management panel
- Active sessions count
- User list with roles

## 🔌 API Endpoints

### Public
- `GET /` - Health check & test credentials

### Authentication
- `POST /auth/login` - Login with email/password
- `POST /auth/logout` - Logout
- `GET /auth/me` - Get current user

### Protected (Requires Login)
- `GET /api/protected` - Returns user-specific data

### Admin Only (Requires Admin Role)
- `GET /api/admin` - Admin dashboard data
- `GET /api/users` - List all users

## 🧪 Testing Scenarios

### Test 1: Regular User Access
1. Login as `demo@example.com`
2. Check Profile tab ✅
3. Check Data tab ✅
4. Try to view Admin tab ⛔ (Should not appear)

### Test 2: Admin Access
1. Login as `admin@example.com`
2. Check all tabs ✅
3. View admin panel ✅
4. See user list ✅

### Test 3: Session Management
1. Login
2. Refresh page → Still logged in ✅
3. Logout → Redirected to login ✅
4. Try to access `/dashboard` → Redirected to login ✅

### Test 4: API Integration
1. Login
2. Go to Data tab
3. Click "Refresh Data"
4. Observe real-time updates ✅

## 🔧 Customization

### Add Your Own User

Edit `backend-local/main.py`:

```python
MOCK_USERS = {
    "demo@example.com": { ... },
    "admin@example.com": { ... },
    "yourname@example.com": {  # Add this
        "id": "user-003",
        "email": "yourname@example.com",
        "password": hashlib.sha256("yourpassword".encode()).hexdigest(),
        "name": "Your Name",
        "roles": ["user"]
    }
}
```

Restart backend, then login with:
- Email: `yourname@example.com`
- Password: `yourpassword`

### Change Token Expiration

In `backend-local/main.py`, find:

```python
"exp": datetime.utcnow() + timedelta(hours=24)  # Change hours
```

### Add New API Endpoints

In `backend-local/main.py`:

```python
@app.get("/api/custom")
async def custom_endpoint(current_user: User = Depends(get_current_user)):
    return {"message": "Custom data", "user": current_user.name}
```

## 🐛 Troubleshooting

**Backend won't start:**
- Check if port 8000 is free: `lsof -i :8000` (Mac/Linux) or `netstat -ano | findstr :8000` (Windows)
- Kill existing process or change port in code

**Frontend won't start:**
- Check if port 3000 is free
- Delete `node_modules` and `package-lock.json`, run `npm install` again

**"Invalid email or password":**
- Double-check credentials (case-sensitive)
- Make sure backend is running
- Check browser console for errors

**Token expired:**
- Just logout and login again
- Or extend token lifetime in backend code

**Admin features not showing:**
- Make sure you're logged in as `admin@example.com`
- Check user roles in response

## 📁 Project Structure

```
backend-local/
├── main.py              # FastAPI app with mock auth
└── requirements.txt     # Python dependencies

frontend-local/
├── src/
│   ├── contexts/
│   │   └── AuthContext.jsx     # Auth state (local version)
│   ├── pages/
│   │   ├── Login.jsx           # Login with email/password
│   │   └── Dashboard.jsx       # Enhanced dashboard
│   └── App.jsx                 # Routes
└── package.json
```

## 🔄 Switching to Azure AD

When ready for production:
1. Use the files in `/backend` and `/frontend` instead
2. Follow `SETUP_GUIDE.md` to configure Azure AD
3. No code changes needed - just environment variables!

## 💡 Tips

- **Browser DevTools:** Open console (F12) to see API calls
- **API Docs:** Visit http://localhost:8000/docs for Swagger UI
- **Network Tab:** Monitor requests/responses in browser DevTools
- **Postman:** Test API endpoints directly

## 🎓 Learning Resources

This local version demonstrates:
- JWT authentication
- Role-based access control (RBAC)
- Protected routes (frontend & backend)
- Session management
- RESTful API design
- React context for state management

Perfect for learning before deploying to production!

## ⚠️ Important Notes

- This is for **development/testing only**
- Not secure for production (uses simple password hashing)
- No database - data is in-memory
- Tokens stored in localStorage (ok for dev)
- For production, use the Azure AD version!

## 🆘 Need Help?

Common issues:
1. **CORS errors:** Make sure backend is running and frontend is on localhost:3000
2. **Module not found:** Run `pip install -r requirements.txt` or `npm install`
3. **Port already in use:** Change port or kill existing process

Happy testing! 🚀
