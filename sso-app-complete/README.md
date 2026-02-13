# SSO Web Application - Azure AD Integration

A complete Single Sign-On (SSO) implementation using Azure Active Directory with React frontend and FastAPI backend.

## 🚀 Features

- ✅ **Azure AD Authentication** - Enterprise-grade SSO
- ✅ **PKCE Flow** - Secure authorization code exchange
- ✅ **JWT Tokens** - Stateless authentication
- ✅ **Role-Based Access Control** - Fine-grained permissions
- ✅ **Protected Routes** - Frontend and backend route protection
- ✅ **Auto Token Validation** - Automatic session management
- ✅ **Production Ready** - Azure deployment configuration

## 📋 Prerequisites

- Python 3.9+
- Node.js 16+
- Azure account with Active Directory
- Git

## 🏃‍♂️ Quick Start

### 1. Clone Repository

```bash
git clone <your-repo>
cd sso-app
```

### 2. Azure AD Setup

1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to **Azure Active Directory** > **App registrations** > **New registration**
3. Configure:
   - Name: `SSO-App`
   - Redirect URI: `http://localhost:3000/auth/callback` (SPA)
4. Copy **Tenant ID** and **Client ID**
5. Go to **Certificates & secrets** > Create **New client secret**
6. Copy the secret value immediately

### 3. Backend Setup

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env

# Edit .env and add your Azure credentials
# AZURE_TENANT_ID=your-tenant-id
# AZURE_CLIENT_ID=your-client-id
# AZURE_CLIENT_SECRET=your-client-secret
# SECRET_KEY=$(openssl rand -hex 32)

# Run backend
python main.py
```

Backend runs at: `http://localhost:8000`

### 4. Frontend Setup

```bash
# Open new terminal
cd frontend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env and add your Azure credentials
# REACT_APP_AZURE_TENANT_ID=your-tenant-id
# REACT_APP_AZURE_CLIENT_ID=your-client-id
# REACT_APP_REDIRECT_URI=http://localhost:3000/auth/callback
# REACT_APP_API_URL=http://localhost:8000

# Run frontend
npm start
```

Frontend runs at: `http://localhost:3000`

### 5. Test the Application

1. Open browser to `http://localhost:3000`
2. Click **"Sign in with Microsoft"**
3. Login with your Azure AD credentials
4. See your dashboard with profile information

## 📁 Project Structure

```
.
├── backend/
│   ├── main.py              # FastAPI application
│   ├── requirements.txt     # Python dependencies
│   └── .env.example         # Environment template
│
├── frontend/
│   ├── src/
│   │   ├── contexts/
│   │   │   └── AuthContext.jsx    # Auth state management
│   │   ├── pages/
│   │   │   ├── Login.jsx          # Login page
│   │   │   ├── AuthCallback.jsx   # OAuth callback
│   │   │   └── Dashboard.jsx      # Protected dashboard
│   │   └── App.jsx                # Main app with routing
│   ├── package.json         # Node dependencies
│   └── .env.example         # Environment template
│
├── SETUP_GUIDE.md          # Detailed setup instructions
├── ARCHITECTURE.md         # System architecture documentation
└── README.md               # This file
```

## 🔐 Authentication Flow

```
1. User clicks "Login"
2. React redirects to Azure AD (with PKCE challenge)
3. User authenticates on Azure AD
4. Azure AD redirects back with auth code
5. React sends code + verifier to FastAPI backend
6. Backend exchanges code for tokens with Azure AD
7. Backend validates Azure AD token
8. Backend creates application JWT
9. Frontend stores JWT and makes authenticated requests
```

## 🛡️ Security Features

- **PKCE (Proof Key for Code Exchange)** - Prevents authorization code interception
- **JWT Signature Verification** - Validates tokens using Azure AD public keys
- **HTTPS Only** - All production traffic encrypted
- **CORS Protection** - Strict origin whitelisting
- **Token Expiration** - 24-hour token lifetime
- **Secure Storage** - Tokens stored in browser localStorage with proper flags

## 🌐 API Endpoints

### Public Endpoints
- `GET /` - Health check

### Authentication Endpoints
- `POST /auth/token` - Exchange auth code for JWT token
- `POST /auth/logout` - Logout user
- `GET /auth/me` - Get current user profile

### Protected Endpoints
- `GET /api/protected` - Requires authentication
- `GET /api/admin` - Requires admin role

## 🚢 Deployment to Azure

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for complete deployment instructions.

### Quick Deploy Commands

**Backend (Container Apps):**
```bash
az containerapp create \
  --name sso-backend \
  --resource-group sso-rg \
  --environment sso-env \
  --image your-registry.azurecr.io/sso-backend:latest \
  --target-port 8000 \
  --ingress external
```

**Frontend (Static Web Apps):**
```bash
az staticwebapp create \
  --name sso-frontend \
  --resource-group sso-rg \
  --source ./frontend/build
```

## 🔧 Configuration

### Backend Environment Variables

```env
AZURE_TENANT_ID=<your-tenant-id>
AZURE_CLIENT_ID=<your-client-id>
AZURE_CLIENT_SECRET=<your-client-secret>
REDIRECT_URI=http://localhost:3000/auth/callback
SECRET_KEY=<generate-with-openssl-rand-hex-32>
```

### Frontend Environment Variables

```env
REACT_APP_AZURE_TENANT_ID=<your-tenant-id>
REACT_APP_AZURE_CLIENT_ID=<your-client-id>
REACT_APP_REDIRECT_URI=http://localhost:3000/auth/callback
REACT_APP_API_URL=http://localhost:8000
```

## 🧪 Testing

### Test Authentication
```bash
# Login and get token
curl -X POST http://localhost:8000/auth/token \
  -H "Content-Type: application/json" \
  -d '{"code": "AUTH_CODE", "code_verifier": "VERIFIER"}'
```

### Test Protected Endpoint
```bash
# Access protected resource
curl http://localhost:8000/api/protected \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 📊 Monitoring

The application includes:
- Request/response logging
- Error tracking
- Token validation metrics
- Azure Application Insights integration (production)

## 🐛 Troubleshooting

### Common Issues

**"Invalid redirect URI"**
- Ensure redirect URI in code matches Azure AD exactly
- Check for trailing slashes

**"CORS error"**
- Verify backend CORS settings include frontend URL
- Check both HTTP and HTTPS if applicable

**"Token validation failed"**
- Verify tenant ID and client ID are correct
- Check system clock is synchronized

**"Code verifier not found"**
- Browser session storage may have been cleared
- Complete the login flow without refreshing

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for more troubleshooting tips.

## 📚 Documentation

- [SETUP_GUIDE.md](./SETUP_GUIDE.md) - Complete setup and deployment guide
- [ARCHITECTURE.md](./ARCHITECTURE.md) - System architecture and diagrams

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
- Check documentation in `/docs`
- Review Azure AD logs in Azure Portal
- Check browser console for frontend errors
- Review backend logs for API errors

## 🎯 Next Steps

After basic setup:

1. **Add Database** - Store user preferences and data
2. **Implement RBAC** - Configure roles in Azure AD
3. **Add Token Refresh** - Seamless session renewal
4. **Enable MFA** - Multi-factor authentication
5. **Set up CI/CD** - Automated deployments
6. **Add Monitoring** - Application Insights integration

## 🔗 Useful Links

- [Azure AD Documentation](https://docs.microsoft.com/azure/active-directory/)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [React Documentation](https://react.dev/)
- [OAuth 2.0 PKCE Flow](https://oauth.net/2/pkce/)
