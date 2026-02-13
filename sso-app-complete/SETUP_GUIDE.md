# SSO Implementation Guide - Complete Setup

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                       Authentication Flow                        │
└─────────────────────────────────────────────────────────────────┘

1. User clicks "Login" on React app
2. React redirects to Azure AD with PKCE challenge
3. User authenticates on Azure AD
4. Azure AD redirects back with authorization code
5. React sends code + verifier to FastAPI backend
6. Backend exchanges code for tokens with Azure AD
7. Backend validates Azure AD token
8. Backend creates application JWT token
9. Backend returns JWT to frontend
10. Frontend stores JWT and makes authenticated API calls

┌──────────────┐         ┌──────────────┐         ┌─────────────┐
│   React SPA  │────────>│  FastAPI     │────────>│  Azure AD   │
│  (Port 3000) │<────────│  (Port 8000) │<────────│   (OAuth)   │
└──────────────┘         └──────────────┘         └─────────────┘
       │                        │
       │    JWT Token           │
       │<───────────────────────│
       │                        │
       │  API Calls (JWT)       │
       │───────────────────────>│
```

## Prerequisites

### Required Tools
- Python 3.9+
- Node.js 16+
- Azure account with admin access
- Git

### Azure AD Setup

#### Step 1: Register Application in Azure Portal

1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to **Azure Active Directory** > **App registrations**
3. Click **New registration**
4. Configure:
   - **Name**: SSO-App (or your preferred name)
   - **Supported account types**: "Accounts in this organizational directory only"
   - **Redirect URI**: 
     - Platform: Single-page application (SPA)
     - URI: `http://localhost:3000/auth/callback`
   - Click **Register**

#### Step 2: Configure Authentication

1. In your app registration, go to **Authentication**
2. Under **Single-page application**, ensure redirect URI is set
3. Under **Implicit grant and hybrid flows**, enable:
   - ✅ ID tokens (used for implicit and hybrid flows)
4. Click **Save**

#### Step 3: Get Credentials

1. Go to **Overview** page of your app registration
2. Copy these values:
   - **Application (client) ID**
   - **Directory (tenant) ID**

3. Go to **Certificates & secrets**
4. Click **New client secret**
5. Add description: "Backend API Secret"
6. Choose expiration (e.g., 24 months)
7. Click **Add**
8. **IMPORTANT**: Copy the secret **Value** immediately (you won't see it again)

#### Step 4: Configure API Permissions

1. Go to **API permissions**
2. Click **Add a permission**
3. Select **Microsoft Graph**
4. Select **Delegated permissions**
5. Add these permissions:
   - `openid`
   - `profile`
   - `email`
   - `User.Read`
6. Click **Add permissions**
7. Click **Grant admin consent** (if you have admin rights)

## Backend Setup

### 1. Create Virtual Environment

```bash
cd backend
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file in the `backend/` directory:

```bash
cp .env.example .env
```

Edit `.env` and add your Azure credentials:

```env
AZURE_TENANT_ID=your-tenant-id-from-azure
AZURE_CLIENT_ID=your-client-id-from-azure
AZURE_CLIENT_SECRET=your-client-secret-from-azure
REDIRECT_URI=http://localhost:3000/auth/callback

# Generate a secure secret key
SECRET_KEY=<run: openssl rand -hex 32>

API_HOST=0.0.0.0
API_PORT=8000
```

### 4. Run Backend Server

```bash
python main.py
```

The API will be available at `http://localhost:8000`

Test it: `curl http://localhost:8000/`

## Frontend Setup

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the `frontend/` directory:

```bash
cp .env.example .env
```

Edit `.env`:

```env
REACT_APP_AZURE_TENANT_ID=your-tenant-id-from-azure
REACT_APP_AZURE_CLIENT_ID=your-client-id-from-azure
REACT_APP_REDIRECT_URI=http://localhost:3000/auth/callback
REACT_APP_API_URL=http://localhost:8000
```

### 3. Run Frontend Application

```bash
npm start
```

The app will open at `http://localhost:3000`

## Testing the Application

1. Open browser to `http://localhost:3000`
2. Click "Sign in with Microsoft"
3. You'll be redirected to Azure AD login
4. Enter your Microsoft credentials
5. Consent to permissions (first time only)
6. You'll be redirected back to the app
7. You should see the Dashboard with your profile info

## Deployment to Azure

### Backend Deployment (Azure Container Apps)

#### 1. Create Container Registry

```bash
# Login to Azure
az login

# Create resource group
az group create --name sso-rg --location eastus

# Create container registry
az acr create --resource-group sso-rg \
  --name ssoacr --sku Basic

# Login to ACR
az acr login --name ssoacr
```

#### 2. Build and Push Docker Image

Create `backend/Dockerfile`:

```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

Build and push:

```bash
cd backend

# Build image
docker build -t ssoacr.azurecr.io/sso-backend:v1 .

# Push to ACR
docker push ssoacr.azurecr.io/sso-backend:v1
```

#### 3. Deploy to Container Apps

```bash
# Create Container App environment
az containerapp env create \
  --name sso-env \
  --resource-group sso-rg \
  --location eastus

# Deploy container app
az containerapp create \
  --name sso-backend \
  --resource-group sso-rg \
  --environment sso-env \
  --image ssoacr.azurecr.io/sso-backend:v1 \
  --target-port 8000 \
  --ingress external \
  --registry-server ssoacr.azurecr.io \
  --env-vars \
    AZURE_TENANT_ID=secretref:tenant-id \
    AZURE_CLIENT_ID=secretref:client-id \
    AZURE_CLIENT_SECRET=secretref:client-secret \
    SECRET_KEY=secretref:secret-key \
  --secrets \
    tenant-id=your-tenant-id \
    client-id=your-client-id \
    client-secret=your-client-secret \
    secret-key=your-secret-key
```

Get the backend URL:
```bash
az containerapp show \
  --name sso-backend \
  --resource-group sso-rg \
  --query properties.configuration.ingress.fqdn
```

### Frontend Deployment (Azure Static Web Apps)

#### 1. Build Frontend

```bash
cd frontend
npm run build
```

#### 2. Update Environment Variables

Update `.env` with production backend URL:

```env
REACT_APP_API_URL=https://your-backend-url.azurecontainerapps.io
```

Rebuild:
```bash
npm run build
```

#### 3. Deploy to Static Web Apps

```bash
# Install Azure Static Web Apps CLI
npm install -g @azure/static-web-apps-cli

# Deploy
az staticwebapp create \
  --name sso-frontend \
  --resource-group sso-rg \
  --location eastus \
  --source build \
  --branch main \
  --token <your-github-token>
```

Or use Azure Portal:
1. Go to Azure Portal
2. Create Static Web App
3. Connect to your GitHub repository
4. Set build folder to `build`
5. Deploy

#### 4. Update Azure AD Redirect URI

1. Go to Azure Portal > Azure AD > App registrations
2. Select your app
3. Go to Authentication
4. Add production redirect URI:
   - `https://your-static-web-app.azurestaticapps.net/auth/callback`

## Security Best Practices

### Production Checklist

- [ ] Use environment variables for all secrets
- [ ] Enable HTTPS only
- [ ] Set secure CORS origins (no wildcards)
- [ ] Implement rate limiting
- [ ] Add request logging and monitoring
- [ ] Use Azure Key Vault for secrets
- [ ] Enable Azure AD Conditional Access
- [ ] Implement token refresh mechanism
- [ ] Add CSP headers
- [ ] Enable Azure DDoS Protection

### Environment Variables

Never commit `.env` files. Add to `.gitignore`:

```
.env
.env.local
.env.production
```

### CORS Configuration

Update backend CORS for production:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://your-production-domain.com",
        "https://your-static-web-app.azurestaticapps.net"
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
```

## Monitoring and Logging

### Add Application Insights

```bash
pip install azure-monitor-opentelemetry
```

Update `main.py`:

```python
from azure.monitor.opentelemetry import configure_azure_monitor

configure_azure_monitor(
    connection_string="your-app-insights-connection-string"
)
```

## Troubleshooting

### Common Issues

**Issue: "Invalid redirect URI"**
- Ensure redirect URI in code matches Azure AD configuration exactly
- Check for trailing slashes

**Issue: "CORS error"**
- Verify backend CORS settings include frontend URL
- Check browser console for exact error

**Issue: "Token validation failed"**
- Verify tenant ID and client ID are correct
- Check token expiration
- Ensure clock sync on server

**Issue: "Code verifier not found"**
- Check browser's session storage
- Ensure user completes flow without page refresh

### Debug Mode

Enable debug logging in backend:

```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

## API Endpoints Reference

### Authentication
- `POST /auth/token` - Exchange auth code for JWT
- `POST /auth/logout` - Logout user
- `GET /auth/me` - Get current user profile

### Protected Routes
- `GET /api/protected` - Example protected endpoint
- `GET /api/admin` - Admin-only endpoint (requires 'admin' role)

## Next Steps

1. **Add Role-Based Access Control (RBAC)**
   - Configure App Roles in Azure AD
   - Update backend to check roles from token

2. **Implement Token Refresh**
   - Store refresh tokens securely
   - Auto-refresh before expiration

3. **Add Multi-Factor Authentication**
   - Enable in Azure AD Conditional Access

4. **Set Up CI/CD Pipeline**
   - GitHub Actions or Azure DevOps
   - Automated testing and deployment

5. **Add Database**
   - Azure Cosmos DB for user data
   - PostgreSQL for relational data

## Support

For issues:
- Check Azure AD logs in Azure Portal
- Review backend logs
- Check browser console for frontend errors
- Verify all environment variables are set correctly

## License

MIT License - See LICENSE file for details
