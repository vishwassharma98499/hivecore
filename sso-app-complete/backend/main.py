"""
FastAPI Backend with Azure AD SSO Implementation
"""
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
import httpx
import jwt
from jwt import PyJWKClient
from datetime import datetime, timedelta
from typing import Optional
import os

app = FastAPI(title="SSO Backend API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # React app URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Azure AD Configuration
AZURE_AD_TENANT_ID = os.getenv("AZURE_TENANT_ID", "your-tenant-id")
AZURE_AD_CLIENT_ID = os.getenv("AZURE_CLIENT_ID", "your-client-id")
AZURE_AD_CLIENT_SECRET = os.getenv("AZURE_CLIENT_SECRET", "your-client-secret")
REDIRECT_URI = os.getenv("REDIRECT_URI", "http://localhost:3000/auth/callback")

# Azure AD endpoints
AUTHORITY = f"https://login.microsoftonline.com/{AZURE_AD_TENANT_ID}"
TOKEN_ENDPOINT = f"{AUTHORITY}/oauth2/v2.0/token"
JWKS_URI = f"{AUTHORITY}/discovery/v2.0/keys"

# Security
security = HTTPBearer()
SECRET_KEY = os.getenv("SECRET_KEY", "your-super-secret-key-change-in-production")
ALGORITHM = "HS256"

# Models
class TokenRequest(BaseModel):
    code: str
    code_verifier: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    expires_in: int
    user: dict

class User(BaseModel):
    id: str
    email: str
    name: str
    roles: list[str] = []

# In-memory storage (use Redis/DB in production)
user_sessions = {}


async def exchange_code_for_token(code: str, code_verifier: str) -> dict:
    """Exchange authorization code for access token"""
    async with httpx.AsyncClient() as client:
        response = await client.post(
            TOKEN_ENDPOINT,
            data={
                "client_id": AZURE_AD_CLIENT_ID,
                "client_secret": AZURE_AD_CLIENT_SECRET,
                "code": code,
                "redirect_uri": REDIRECT_URI,
                "grant_type": "authorization_code",
                "code_verifier": code_verifier,
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        
        if response.status_code != 200:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Token exchange failed: {response.text}"
            )
        
        return response.json()


async def validate_azure_token(token: str) -> dict:
    """Validate Azure AD JWT token"""
    try:
        # Get signing keys from Azure AD
        jwks_client = PyJWKClient(JWKS_URI)
        signing_key = jwks_client.get_signing_key_from_jwt(token)
        
        # Decode and validate token
        decoded = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            audience=AZURE_AD_CLIENT_ID,
            issuer=f"https://login.microsoftonline.com/{AZURE_AD_TENANT_ID}/v2.0"
        )
        
        return decoded
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired"
        )
    except jwt.InvalidTokenError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {str(e)}"
        )


def create_app_token(user_data: dict) -> str:
    """Create application JWT token"""
    payload = {
        "sub": user_data["oid"],  # Object ID from Azure AD
        "email": user_data.get("email") or user_data.get("preferred_username"),
        "name": user_data.get("name"),
        "roles": user_data.get("roles", []),
        "exp": datetime.utcnow() + timedelta(hours=24)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    """Dependency to get current authenticated user"""
    token = credentials.credentials
    
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user = User(
            id=payload["sub"],
            email=payload["email"],
            name=payload["name"],
            roles=payload.get("roles", [])
        )
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired"
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials"
        )


# Routes
@app.get("/")
async def root():
    return {"message": "SSO Backend API", "status": "running"}


@app.post("/auth/token", response_model=TokenResponse)
async def login(token_request: TokenRequest):
    """
    Exchange authorization code for access token
    
    Flow:
    1. Receive auth code from frontend
    2. Exchange code for Azure AD token
    3. Validate Azure AD token
    4. Create application JWT
    5. Return to frontend
    """
    # Exchange code for Azure AD tokens
    azure_tokens = await exchange_code_for_token(
        token_request.code,
        token_request.code_verifier
    )
    
    # Validate the ID token
    user_data = await validate_azure_token(azure_tokens["id_token"])
    
    # Create application token
    app_token = create_app_token(user_data)
    
    # Store session (optional, for logout tracking)
    user_sessions[user_data["oid"]] = {
        "logged_in_at": datetime.utcnow().isoformat(),
        "email": user_data.get("email") or user_data.get("preferred_username")
    }
    
    return TokenResponse(
        access_token=app_token,
        token_type="Bearer",
        expires_in=86400,  # 24 hours
        user={
            "id": user_data["oid"],
            "email": user_data.get("email") or user_data.get("preferred_username"),
            "name": user_data.get("name"),
            "roles": user_data.get("roles", [])
        }
    )


@app.post("/auth/logout")
async def logout(current_user: User = Depends(get_current_user)):
    """Logout user and invalidate session"""
    if current_user.id in user_sessions:
        del user_sessions[current_user.id]
    
    return {"message": "Logged out successfully"}


@app.get("/auth/me")
async def get_user_profile(current_user: User = Depends(get_current_user)):
    """Get current user profile"""
    return current_user


@app.get("/api/protected")
async def protected_route(current_user: User = Depends(get_current_user)):
    """Example protected route"""
    return {
        "message": f"Hello {current_user.name}!",
        "user": current_user,
        "data": "This is protected data"
    }


@app.get("/api/admin")
async def admin_route(current_user: User = Depends(get_current_user)):
    """Example admin-only route"""
    if "admin" not in current_user.roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    
    return {
        "message": "Admin access granted",
        "admin_data": "Sensitive admin information"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
