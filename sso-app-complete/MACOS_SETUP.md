# 🍎 macOS Setup Guide - SSO Application

## ⚠️ Fix Python Version Issue

Your Mac is using the old system Python 2.7. You need Python 3.9+.

---

## 🔧 Install Python 3 (Choose One Method)

### Method 1: Homebrew (Recommended)

```bash
# Install Homebrew if you don't have it
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Python 3
brew install python3

# Verify installation
python3 --version    # Should show Python 3.9+
```

### Method 2: Download from Python.org

1. Go to https://www.python.org/downloads/
2. Download latest Python 3 for macOS
3. Install the .pkg file
4. Verify: `python3 --version`

---

## 🚀 Quick Start (Updated for macOS)

### Backend Setup

```bash
# Navigate to backend
cd backend-local

# Create virtual environment with python3
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate

# Your prompt should now show (venv)

# Install dependencies
pip install -r requirements.txt

# Run the backend
python main.py
```

### Frontend Setup (New Terminal)

```bash
# Navigate to frontend
cd frontend-local

# Install Node.js if needed (using Homebrew)
brew install node

# Verify Node installation
node --version    # Should show v16+
npm --version

# Install dependencies
npm install

# Run the frontend
npm start
```

---

## 📋 Complete Setup Commands (Copy-Paste Ready)

### Terminal 1 - Backend:

```bash
cd backend-local
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
```

You should see:
```
🚀 Mock SSO Backend - Local Development Mode
Test Credentials:
  📧 demo@example.com / password123 (User)
  👑 admin@example.com / admin123 (Admin)
API running at: http://localhost:8000
```

### Terminal 2 - Frontend:

```bash
cd frontend-local
npm install
npm start
```

Browser opens automatically at http://localhost:3000

---

## 🍺 Install Node.js (If Needed)

### Using Homebrew:

```bash
# Install Node.js
brew install node

# Verify
node --version
npm --version
```

### Using Official Installer:

1. Go to https://nodejs.org/
2. Download macOS installer
3. Install the .pkg file

---

## 🐛 Common macOS Issues & Fixes

### Issue 1: "python: command not found"

**Fix:**
```bash
# Use python3 instead
python3 -m venv venv
```

### Issue 2: "pip: command not found" after activating venv

**Fix:**
```bash
# Deactivate and recreate
deactivate
rm -rf venv
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Issue 3: "Permission denied" when installing

**Fix:**
```bash
# Don't use sudo! Use virtual environment instead
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Issue 4: Port 8000 or 3000 already in use

**Find and kill process:**
```bash
# For port 8000 (backend)
lsof -ti:8000 | xargs kill -9

# For port 3000 (frontend)
lsof -ti:3000 | xargs kill -9
```

### Issue 5: "xcrun: error: invalid active developer path"

**Fix (after macOS update):**
```bash
xcode-select --install
```

---

## ✅ Verification Steps

### 1. Check Python:
```bash
python3 --version
# Should show: Python 3.9.x or higher
```

### 2. Check Node:
```bash
node --version
# Should show: v16.x.x or higher

npm --version
# Should show: 8.x.x or higher
```

### 3. Check Virtual Environment:
```bash
cd backend-local
python3 -m venv venv
source venv/bin/activate
which python
# Should show: /path/to/backend-local/venv/bin/python
```

---

## 🎯 Step-by-Step First Time Setup

### Step 1: Install Prerequisites

```bash
# Install Homebrew (if not installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Python 3
brew install python3

# Install Node.js
brew install node

# Verify installations
python3 --version
node --version
npm --version
```

### Step 2: Extract and Navigate

```bash
# Extract the zip
unzip sso-app-complete.zip

# Navigate to project
cd sso-app-complete
```

### Step 3: Backend Setup

```bash
# Go to backend
cd backend-local

# Create virtual environment
python3 -m venv venv

# Activate it
source venv/bin/activate

# You should see (venv) in your prompt

# Install dependencies
pip install -r requirements.txt

# Run backend
python main.py
```

### Step 4: Frontend Setup (New Terminal Window)

```bash
# Navigate to project root first
cd /path/to/sso-app-complete

# Go to frontend
cd frontend-local

# Install dependencies
npm install

# Run frontend
npm start
```

### Step 5: Test

- Browser should open at http://localhost:3000
- Click "Show Test Users"
- Click "Quick Login" for demo user
- Explore the dashboard!

---

## 🔄 Deactivating Virtual Environment

When you're done:

```bash
# In the terminal with (venv) active:
deactivate
```

---

## 📝 Create Aliases (Optional)

Add to your `~/.zshrc` or `~/.bash_profile`:

```bash
# SSO Project Aliases
alias sso-backend='cd ~/path/to/sso-app-complete/backend-local && source venv/bin/activate && python main.py'
alias sso-frontend='cd ~/path/to/sso-app-complete/frontend-local && npm start'
```

Then reload:
```bash
source ~/.zshrc  # or source ~/.bash_profile
```

Now you can just type:
```bash
sso-backend   # Starts backend
sso-frontend  # Starts frontend (in new terminal)
```

---

## 🍎 macOS-Specific Notes

### 1. Gatekeeper Warning
If you get a security warning when running Python:
- Go to **System Preferences** > **Security & Privacy**
- Click **"Allow Anyway"** for Python

### 2. Firewall
If asked about network access:
- Click **"Allow"** for both Python and Node

### 3. Terminal Permissions
If you get permission errors:
- **System Preferences** > **Security & Privacy** > **Privacy**
- Grant **Full Disk Access** to Terminal

### 4. Using iTerm2?
Works great! Just follow the same commands.

---

## 🎨 Recommended macOS Tools

### VS Code (Code Editor)
```bash
brew install --cask visual-studio-code
```

### Postman (API Testing)
```bash
brew install --cask postman
```

### Oh My Zsh (Better Terminal)
```bash
sh -c "$(curl -fsSL https://raw.githubusercontent.com/ohmyzsh/ohmyzsh/master/tools/install.sh)"
```

---

## 📊 Quick Reference

| Task | Command |
|------|---------|
| Create venv | `python3 -m venv venv` |
| Activate venv | `source venv/bin/activate` |
| Deactivate venv | `deactivate` |
| Install deps | `pip install -r requirements.txt` |
| Run backend | `python main.py` |
| Install npm | `npm install` |
| Run frontend | `npm start` |
| Kill port 8000 | `lsof -ti:8000 \| xargs kill -9` |
| Kill port 3000 | `lsof -ti:3000 \| xargs kill -9` |

---

## 🆘 Still Having Issues?

### Python Not Found
```bash
# Check what Python versions you have
which python
which python3
ls -la /usr/local/bin/python*

# If no python3, install it:
brew install python3
```

### Pip Not Working
```bash
# After activating venv, upgrade pip:
python -m pip install --upgrade pip
```

### NPM Install Fails
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and try again
rm -rf node_modules
npm install
```

### Can't Access Localhost
```bash
# Check if backend is running
curl http://localhost:8000

# Check if frontend is running
curl http://localhost:3000
```

---

## ✅ Success Checklist

- [ ] Python 3.9+ installed (`python3 --version`)
- [ ] Node.js 16+ installed (`node --version`)
- [ ] Virtual environment created and activated
- [ ] Backend dependencies installed
- [ ] Backend running on http://localhost:8000
- [ ] Frontend dependencies installed
- [ ] Frontend running on http://localhost:3000
- [ ] Can login with demo@example.com

---

## 🎓 Next Steps After Setup

1. ✅ Test login with both demo and admin users
2. ✅ Explore all dashboard tabs
3. ✅ Check API docs: http://localhost:8000/docs
4. ✅ Read `LOCAL_DEV_GUIDE.md` for more features
5. ✅ Customize and build your own features!

---

## 💡 Pro Tips for Mac Users

1. **Use Homebrew** for package management
2. **iTerm2** is better than default Terminal
3. **Oh My Zsh** makes terminal prettier
4. **VS Code** is great for this project
5. **Create aliases** for quick startup

---

## 🔗 Useful Links

- Python for macOS: https://www.python.org/downloads/macos/
- Homebrew: https://brew.sh/
- Node.js: https://nodejs.org/
- VS Code: https://code.visualstudio.com/

---

## 🎉 You're Ready!

Now run:

```bash
cd backend-local
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
```

Happy coding on your Mac! 🚀🍎
