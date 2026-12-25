from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import SessionLocal, engine, Base
from app import models
import bcrypt
from jose import JWTError, jwt
from datetime import datetime, timedelta
import os
import requests

# Create tables
Base.metadata.create_all(bind=engine)

router = APIRouter()
security = HTTPBearer()

SECRET_KEY = os.getenv("SECRET_KEY", "appforge-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# OAuth Provider Configs
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")
GITHUB_CLIENT_ID = os.getenv("GITHUB_CLIENT_ID", "")
GITHUB_CLIENT_SECRET = os.getenv("GITHUB_CLIENT_SECRET", "")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")


class RegisterRequest(BaseModel):
    email: str
    name: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class GoogleAuthRequest(BaseModel):
    access_token: str


class GitHubAuthRequest(BaseModel):
    code: str


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def verify_password(plain_password, hashed_password):
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))


def get_password_hash(password):
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid token")
    return user


def get_or_create_oauth_user(db: Session, email: str, name: str, provider: str):
    """Get existing user or create new one from OAuth provider."""
    user = db.query(models.User).filter(models.User.email == email).first()
    if user:
        return user
    user = models.User(
        email=email,
        name=name,
        password_hash=get_password_hash(os.urandom(32).hex()),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/register")
async def register(data: RegisterRequest, db: Session = Depends(get_db)):
    try:
        existing = db.query(models.User).filter(models.User.email == data.email).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
        user = models.User(
            email=data.email,
            name=data.name,
            password_hash=get_password_hash(data.password),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return {"id": user.id, "email": user.email, "name": user.name}
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal error: {str(e)}")


@router.post("/login")
async def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == data.email).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    access_token = create_access_token(data={"sub": user.email})
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "token": access_token,
    }


@router.post("/auth/google")
async def google_auth(data: GoogleAuthRequest, db: Session = Depends(get_db)):
    """Authenticate user with Google OAuth access token."""
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Google OAuth not configured")

    try:
        token_info_url = f"https://oauth2.googleapis.com/tokeninfo?access_token={data.access_token}"
        response = requests.get(token_info_url)
        if response.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid Google access token")

        token_info = response.json()

        if token_info.get("audience") != GOOGLE_CLIENT_ID:
            raise HTTPException(status_code=401, detail="Invalid Google client ID")

        email = token_info.get("email")
        name = token_info.get("name", email)

        if not email:
            raise HTTPException(status_code=401, detail="No email from Google")

        user = get_or_create_oauth_user(db, email, name, "google")
        access_token = create_access_token(data={"sub": user.email})
        return {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "token": access_token,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Google auth error: {str(e)}")


@router.post("/auth/github")
async def github_auth(data: GitHubAuthRequest, db: Session = Depends(get_db)):
    """Authenticate user with GitHub OAuth code."""
    if not GITHUB_CLIENT_ID or not GITHUB_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="GitHub OAuth not configured")

    try:
        token_response = requests.post(
            "https://github.com/login/oauth/access_token",
            data={
                "client_id": GITHUB_CLIENT_ID,
                "client_secret": GITHUB_CLIENT_SECRET,
                "code": data.code,
            },
            headers={"Accept": "application/json"},
        )
        if token_response.status_code != 200:
            raise HTTPException(status_code=401, detail="Failed to exchange GitHub code")

        token_data = token_response.json()
        access_token = token_data.get("access_token")
        if not access_token:
            raise HTTPException(status_code=401, detail="No access token from GitHub")

        user_response = requests.get(
            "https://api.github.com/user",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if user_response.status_code != 200:
            raise HTTPException(status_code=401, detail="Failed to get GitHub user info")

        user_info = user_response.json()
        email = user_info.get("email")
        name = user_info.get("name") or user_info.get("login") or email

        if not email:
            emails_response = requests.get(
                "https://api.github.com/user/emails",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if emails_response.status_code == 200:
                emails = emails_response.json()
                primary_email = next(
                    (e for e in emails if e.get("primary")), None
                )
                if primary_email:
                    email = primary_email.get("email")

        if not email:
            raise HTTPException(status_code=401, detail="No email from GitHub")

        user = get_or_create_oauth_user(db, email, name, "github")
        access_token_jwt = create_access_token(data={"sub": user.email})
        return {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "token": access_token_jwt,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"GitHub auth error: {str(e)}")


@router.get("/me")
async def me(current_user: models.User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name,
    }


@router.post("/logout")
async def logout():
    return {"message": "Logged out successfully"}


# In-memory reset token storage (for MVP; production should use database)
reset_tokens: dict = {}


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


@router.post("/forgot-password")
async def forgot_password(data: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """Send password reset link to user's email."""
    user = db.query(models.User).filter(models.User.email == data.email).first()
    if not user:
        return {"message": "If an account exists with this email, a reset link has been sent."}

    # Generate reset token
    reset_token = jwt.encode(
        {"sub": user.email, "type": "password_reset"},
        SECRET_KEY,
        algorithm=ALGORITHM,
    )
    reset_tokens[reset_token] = {
        "email": user.email,
        "user_id": user.id,
        "created_at": datetime.utcnow(),
    }

    # In production, send email here. For MVP, return the token so user can reset.
    return {
        "message": "Password reset link has been sent to your email.",
        "reset_token": reset_token,  # Remove this in production
        "reset_url": f"{os.getenv('FRONTEND_URL', 'http://localhost:3000')}/reset-password?token={reset_token}",
    }


@router.post("/reset-password")
async def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    """Reset password using reset token."""
    try:
        payload = jwt.decode(data.token, SECRET_KEY, algorithms=[ALGORITHM])
        if payload.get("type") != "password_reset":
            raise HTTPException(status_code=400, detail="Invalid token type")
        email = payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=400, detail="Invalid or expired token")

    # Verify token exists in our store
    if data.token not in reset_tokens:
        raise HTTPException(status_code=400, detail="Invalid or expired token")

    token_data = reset_tokens[data.token]
    if token_data["email"] != email:
        raise HTTPException(status_code=400, detail="Invalid token")

    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Update password
    user.password_hash = get_password_hash(data.new_password)
    db.commit()

    # Remove used token
    del reset_tokens[data.token]

    return {"message": "Password has been reset successfully. You can now login."}

