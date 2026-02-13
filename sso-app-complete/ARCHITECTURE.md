# SSO Architecture Documentation

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           User Authentication Flow                       │
└─────────────────────────────────────────────────────────────────────────┘

┌──────────────┐                                              ┌─────────────┐
│              │  1. Click "Login"                           │             │
│    User      │─────────────────────────────────────────────>│   React     │
│   Browser    │                                              │     SPA     │
│              │<─────────────────────────────────────────────│             │
└──────────────┘  2. Redirect to Azure AD                    └─────────────┘
       │                                                             │
       │                                                             │
       │  3. Auth Request (PKCE)                                    │
       v                                                             │
┌──────────────┐                                                    │
│              │  4. User Login                                     │
│   Azure AD   │                                                    │
│  (Microsoft  │  5. User Consent                                  │
│   Identity)  │                                                    │
│              │  6. Return Auth Code                               │
└──────────────┘                                                    │
       │                                                             │
       │  7. Redirect to /auth/callback?code=XXX                    │
       v                                                             │
┌──────────────┐                                              ┌─────────────┐
│              │  8. Send Code + Verifier                     │             │
│   Browser    │─────────────────────────────────────────────>│  FastAPI    │
│              │                                              │   Backend   │
│              │<─────────────────────────────────────────────│             │
└──────────────┘  12. Return JWT + User Data                 └─────────────┘
       │                                                             │
       │                                                             │
       │  13. Store JWT in localStorage                             │
       │  14. Authenticated API Calls (Bearer Token)                │
       │                                                             │
       └─────────────────────────────────────────────────────────────┘

                Backend Internal Flow (Steps 9-11)
                ┌─────────────────────────────────┐
                │ 9. Exchange Code for Token      │
                │    (with Azure AD)              │
                ├─────────────────────────────────┤
                │ 10. Validate Azure AD Token     │
                │    - Verify signature           │
                │    - Check audience             │
                │    - Check expiration           │
                ├─────────────────────────────────┤
                │ 11. Create Application JWT      │
                │    - Add custom claims          │
                │    - Set expiration (24h)       │
                └─────────────────────────────────┘
```

## Component Architecture

```
┌───────────────────────────────────────────────────────────────────────────┐
│                            Frontend (React)                               │
├───────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ┌─────────────────┐  ┌──────────────────┐  ┌────────────────────────┐  │
│  │  AuthContext    │  │   Pages          │  │   Components           │  │
│  │                 │  │                  │  │                        │  │
│  │  - login()      │  │  - Login         │  │  - ProtectedRoute      │  │
│  │  - logout()     │  │  - AuthCallback  │  │  - UserProfile         │  │
│  │  - handleCB()   │  │  - Dashboard     │  │  - Navigation          │  │
│  │  - apiRequest() │  │                  │  │                        │  │
│  └─────────────────┘  └──────────────────┘  └────────────────────────┘  │
│                                                                           │
│  State Management: React Context + localStorage                          │
│  Routing: React Router v6                                                │
│  Auth Flow: Authorization Code with PKCE                                 │
│                                                                           │
└───────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ HTTP/REST
                                    │ Bearer Token
                                    ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                          Backend (FastAPI)                                │
├───────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Authentication Routes                                              │ │
│  │  - POST /auth/token      (exchange code for JWT)                   │ │
│  │  - POST /auth/logout     (invalidate session)                      │ │
│  │  - GET  /auth/me         (get user profile)                        │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Protected Routes (Require Authentication)                          │ │
│  │  - GET  /api/protected   (user-level access)                        │ │
│  │  - GET  /api/admin       (admin role required)                      │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Middleware & Security                                              │ │
│  │  - CORS (Cross-Origin Resource Sharing)                             │ │
│  │  - HTTPBearer (Token extraction)                                    │ │
│  │  - Dependency Injection (get_current_user)                          │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  Core Functions                                                     │ │
│  │  - exchange_code_for_token()  → Azure AD API call                  │ │
│  │  - validate_azure_token()     → JWT verification with JWKS         │ │
│  │  - create_app_token()         → Generate app JWT                   │ │
│  │  - get_current_user()         → Validate & extract user from JWT   │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
└───────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ OAuth 2.0
                                    │ OpenID Connect
                                    ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                        Azure Active Directory                             │
├───────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  OAuth 2.0 Endpoints:                                                    │
│  - /oauth2/v2.0/authorize    (user login & consent)                      │
│  - /oauth2/v2.0/token        (token exchange)                            │
│  - /discovery/v2.0/keys      (JWKS - public keys for verification)       │
│                                                                           │
│  Tokens Issued:                                                          │
│  - ID Token (JWT with user claims)                                       │
│  - Access Token (for Microsoft Graph API)                                │
│  - Refresh Token (optional, for token renewal)                           │
│                                                                           │
└───────────────────────────────────────────────────────────────────────────┘
```

## Security Architecture

```
┌───────────────────────────────────────────────────────────────────────────┐
│                        Security Layers                                    │
└───────────────────────────────────────────────────────────────────────────┘

Layer 1: Transport Security
┌─────────────────────────────────────────────────────────────────────────┐
│  • HTTPS/TLS encryption for all communications                          │
│  • Azure Front Door with WAF (Web Application Firewall)                 │
│  • DDoS protection                                                       │
└─────────────────────────────────────────────────────────────────────────┘

Layer 2: Authentication (Identity Verification)
┌─────────────────────────────────────────────────────────────────────────┐
│  • PKCE (Proof Key for Code Exchange) - prevents code interception      │
│  • Azure AD authentication - enterprise-grade identity provider          │
│  • JWT tokens with signature verification                                │
│  • Token expiration (24 hours default)                                   │
│  • Secure token storage (httpOnly cookies or secure storage)             │
└─────────────────────────────────────────────────────────────────────────┘

Layer 3: Authorization (Access Control)
┌─────────────────────────────────────────────────────────────────────────┐
│  • Role-based access control (RBAC)                                      │
│  • Dependency injection for route protection                             │
│  • Scope validation                                                      │
│  • Custom claims in JWT                                                  │
└─────────────────────────────────────────────────────────────────────────┘

Layer 4: Application Security
┌─────────────────────────────────────────────────────────────────────────┐
│  • CORS policy (strict origin whitelist)                                 │
│  • Input validation (Pydantic models)                                    │
│  • Rate limiting (Azure API Management)                                  │
│  • SQL injection prevention (parameterized queries)                      │
│  • XSS prevention (Content Security Policy)                              │
└─────────────────────────────────────────────────────────────────────────┘

Layer 5: Secrets Management
┌─────────────────────────────────────────────────────────────────────────┐
│  • Azure Key Vault for sensitive data                                    │
│  • Environment variables (never hardcoded)                               │
│  • Separate credentials per environment (dev/staging/prod)               │
│  • Automatic secret rotation                                             │
└─────────────────────────────────────────────────────────────────────────┘

Layer 6: Monitoring & Logging
┌─────────────────────────────────────────────────────────────────────────┐
│  • Azure Application Insights (telemetry)                                │
│  • Azure Monitor (infrastructure metrics)                                │
│  • Audit logs for authentication events                                  │
│  • Anomaly detection                                                     │
│  • Security alerts                                                       │
└─────────────────────────────────────────────────────────────────────────┘
```

## Token Flow Details

```
┌───────────────────────────────────────────────────────────────────────────┐
│                     PKCE (Authorization Code Flow)                        │
└───────────────────────────────────────────────────────────────────────────┘

Frontend (React)                Backend (FastAPI)            Azure AD
─────────────────────────────────────────────────────────────────────────────

1. Generate PKCE
   - code_verifier (random 128 chars)
   - code_challenge = SHA256(verifier)
   - Store verifier in sessionStorage
                                                          
2. Redirect to Azure AD ──────────────────────────────────>
   with code_challenge                                       Login Page
                                                              │
                                                              │ User enters
                                                              │ credentials
                                                              │
3. Receive auth code  <────────────────────────────────────  Auth Code
   at /auth/callback?code=ABC123
   
4. Send to backend ──────────────>
   { code, code_verifier }
                                  
                                  5. Exchange code ────────>
                                     for tokens with           Validate:
                                     verifier                  - code
                                                               - verifier
                                                               - client_id
                                                               
                                  6. Receive tokens <─────────
                                     - id_token (JWT)
                                     - access_token
                                     
                                  7. Validate id_token
                                     - Signature (JWKS)
                                     - Audience
                                     - Issuer
                                     - Expiration
                                     
                                  8. Extract user claims
                                     - oid (user ID)
                                     - name
                                     - email
                                     - roles
                                     
                                  9. Create app JWT
                                     with custom claims
                                     
9. Receive app JWT  <─────────────
   + user data
   
10. Store JWT in
    localStorage
    
11. Make API calls ─────────────>
    with Bearer token
                                  12. Validate JWT
                                      - Signature
                                      - Expiration
                                      
                                  13. Extract user
                                      from token
                                      
                                  14. Check permissions
                                  
15. Receive response <─────────────
```

## Deployment Architecture (Azure)

```
┌───────────────────────────────────────────────────────────────────────────┐
│                        Azure Cloud Architecture                           │
└───────────────────────────────────────────────────────────────────────────┘

                            Internet
                               │
                               ▼
                    ┌──────────────────────┐
                    │  Azure Front Door    │
                    │  + WAF + CDN         │
                    └──────────────────────┘
                               │
                ┌──────────────┴──────────────┐
                │                             │
                ▼                             ▼
    ┌───────────────────────┐    ┌──────────────────────┐
    │ Azure Static Web Apps │    │  Azure API           │
    │ (React Frontend)      │    │  Management          │
    │                       │    │  (Rate Limit, Auth)  │
    │ - Auto HTTPS          │    └──────────────────────┘
    │ - Global CDN          │                │
    │ - Auto scaling        │                ▼
    └───────────────────────┘    ┌──────────────────────┐
                                  │ Azure Container Apps │
                                  │ (FastAPI Backend)    │
                                  │                      │
                                  │ - Auto scaling       │
                                  │ - Zero to N replicas │
                                  │ - HTTPS ingress      │
                                  └──────────────────────┘
                                             │
                    ┌────────────────────────┼─────────────────────┐
                    │                        │                     │
                    ▼                        ▼                     ▼
        ┌───────────────────┐   ┌───────────────────┐  ┌──────────────────┐
        │ Azure Key Vault   │   │ Azure Cosmos DB   │  │ Azure Monitor +  │
        │ (Secrets)         │   │ (User Data)       │  │ App Insights     │
        │                   │   │                   │  │ (Logging)        │
        │ - Client secrets  │   │ - User profiles   │  │                  │
        │ - Signing keys    │   │ - Sessions        │  │ - Telemetry      │
        │ - Connection strs │   │ - RBAC data       │  │ - Alerts         │
        └───────────────────┘   └───────────────────┘  └──────────────────┘

                    ┌──────────────────────┐
                    │  Azure AD            │
                    │  (Identity Provider) │
                    │                      │
                    │  - User directory    │
                    │  - App registration  │
                    │  - Conditional access│
                    └──────────────────────┘

Supporting Services:
┌────────────────────────────────────────────────────────────────────────┐
│ - Azure Container Registry (Docker images)                             │
│ - Azure DevOps / GitHub Actions (CI/CD)                                │
│ - Azure Virtual Network (isolation)                                    │
│ - Azure DDoS Protection                                                │
│ - Azure Backup (disaster recovery)                                     │
└────────────────────────────────────────────────────────────────────────┘
```

## Data Flow Diagram

```
User Authentication Flow:

┌────────┐     ┌─────────┐     ┌─────────┐     ┌──────────┐
│ User   │────>│ React   │────>│ Azure   │────>│ FastAPI  │
│ Action │     │ App     │     │ AD      │     │ Backend  │
└────────┘     └─────────┘     └─────────┘     └──────────┘
    │              │                │                │
    │ 1.Click      │                │                │
    │ Login        │                │                │
    │─────────────>│                │                │
    │              │ 2.Redirect     │                │
    │              │ with PKCE      │                │
    │              │───────────────>│                │
    │              │                │ 3.Show         │
    │              │                │ Login          │
    │              │                │<───────────────│
    │ 4.Enter      │                │                │
    │ credentials  │                │                │
    │──────────────────────────────>│                │
    │              │                │ 5.Validate     │
    │              │                │ & create       │
    │              │                │ auth code      │
    │              │ 6.Redirect     │                │
    │              │ with code      │                │
    │              │<───────────────│                │
    │              │ 7.POST         │                │
    │              │ code+verifier  │                │
    │              │────────────────────────────────>│
    │              │                │ 8.Exchange     │
    │              │                │ code           │
    │              │                │<───────────────│
    │              │                │ 9.Return       │
    │              │                │ tokens         │
    │              │                │───────────────>│
    │              │                │                │ 10.Validate
    │              │                │                │ & create JWT
    │              │ 11.Return      │                │
    │              │ JWT + user     │                │
    │              │<────────────────────────────────│
    │ 12.Store     │                │                │
    │ JWT          │                │                │
    │<─────────────│                │                │
    │              │ 13.API call    │                │
    │              │ Bearer JWT     │                │
    │              │────────────────────────────────>│
    │              │                │                │ 14.Validate
    │              │                │                │ JWT & auth
    │              │ 15.Response    │                │
    │              │<────────────────────────────────│
    │ 16.Display   │                │                │
    │<─────────────│                │                │
```

## Error Handling Flow

```
Error Scenarios and Handling:

1. Invalid Credentials (Azure AD)
   User → Azure AD → Error page → User retry

2. Token Expired
   Frontend → Backend → 401 Unauthorized → Logout → Redirect to Login

3. Invalid Token Signature
   Frontend → Backend → 401 Unauthorized → Logout → Redirect to Login

4. Missing Permissions (RBAC)
   Frontend → Backend → 403 Forbidden → Show error message

5. Network Failure
   Frontend → Retry logic → Show error toast → Allow manual retry

6. CORS Error
   Frontend → Backend → Network error → Check configuration

7. Code Verifier Mismatch
   Frontend → Backend → Azure AD → 400 Bad Request → Clear session → Retry login
```

This architecture provides:
- **Security**: Multi-layer defense with Azure AD, JWT, PKCE
- **Scalability**: Auto-scaling with Azure Container Apps
- **Reliability**: Health checks, monitoring, redundancy
- **Performance**: CDN, caching, optimized queries
- **Maintainability**: Clear separation of concerns, microservices pattern
