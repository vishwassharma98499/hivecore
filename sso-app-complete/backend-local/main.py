"""
FastAPI Backend with Mock Authentication (Local Development)
No Azure AD required - for testing purposes only
"""
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
import jwt
from datetime import datetime, timedelta
from typing import Optional
import hashlib

app = FastAPI(title="Mock SSO Backend API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
security = HTTPBearer()
SECRET_KEY = "local-dev-secret-key-change-in-production"
ALGORITHM = "HS256"

# Mock user database (in-memory)
MOCK_USERS = {
    "demo@example.com": {
        "id": "user-001",
        "email": "demo@example.com",
        "password": hashlib.sha256("password123".encode()).hexdigest(),
        "name": "Demo User",
        "roles": ["user"]
    },
    "admin@example.com": {
        "id": "user-002",
        "email": "admin@example.com",
        "password": hashlib.sha256("admin123".encode()).hexdigest(),
        "name": "Admin User",
        "roles": ["user", "admin"]
    }
}

# Models
class LoginRequest(BaseModel):
    email: str
    password: str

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

# In-memory storage
user_sessions = {}


def hash_password(password: str) -> str:
    """Hash password using SHA256"""
    return hashlib.sha256(password.encode()).hexdigest()


def create_token(user_data: dict) -> str:
    """Create JWT token"""
    payload = {
        "sub": user_data["id"],
        "email": user_data["email"],
        "name": user_data["name"],
        "roles": user_data["roles"],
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
    return {
        "message": "Mock SSO Backend API (Local Development)",
        "status": "running",
        "mode": "local",
        "test_users": [
            {"email": "demo@example.com", "password": "password123", "role": "user"},
            {"email": "admin@example.com", "password": "admin123", "role": "admin"}
        ]
    }


@app.post("/auth/login", response_model=TokenResponse)
async def login(credentials: LoginRequest):
    """
    Mock login with email/password
    """
    # Find user
    user = MOCK_USERS.get(credentials.email)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Verify password
    password_hash = hash_password(credentials.password)
    if password_hash != user["password"]:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Create token
    token = create_token(user)
    
    # Store session
    user_sessions[user["id"]] = {
        "logged_in_at": datetime.utcnow().isoformat(),
        "email": user["email"]
    }
    
    return TokenResponse(
        access_token=token,
        token_type="Bearer",
        expires_in=86400,
        user={
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "roles": user["roles"]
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
        "data": "This is protected data",
        "timestamp": datetime.utcnow().isoformat()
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
        "admin_data": "Sensitive admin information",
        "users_count": len(MOCK_USERS),
        "sessions_count": len(user_sessions)
    }


@app.get("/api/users")
async def list_users(current_user: User = Depends(get_current_user)):
    """List all users (demo endpoint)"""
    if "admin" not in current_user.roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    
    return {
        "users": [
            {
                "id": user["id"],
                "email": user["email"],
                "name": user["name"],
                "roles": user["roles"]
            }
            for user in MOCK_USERS.values()
        ]
    }


if __name__ == "__main__":
    import uvicorn
    print("\n" + "="*60)
    print("🚀 Mock SSO Backend - Local Development Mode")
    print("="*60)
    print("\nTest Credentials:")
    print("  📧 demo@example.com / password123 (User)")
    print("  👑 admin@example.com / admin123 (Admin)")
    print("\nAPI running at: http://localhost:8000")
    print("Documentation: http://localhost:8000/docs")
    print("="*60 + "\n")
    
    uvicorn.run(app, host="0.0.0.0", port=8000)
