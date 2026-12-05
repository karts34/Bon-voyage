from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.rate_limit import auth_rate_limiter, rate_limit_dependency
from app.database.session import get_db
from app.models.entities import Notification, User, UserPreference, UserProfile
from app.schemas.api import (
    FirebaseLoginRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
)
from app.security.auth import (
    create_access_token,
    hash_password,
    verify_firebase_token_if_configured,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])
settings = get_settings()


@router.post("/register", status_code=status.HTTP_201_CREATED, dependencies=[Depends(rate_limit_dependency(auth_rate_limiter))])
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=payload.email.lower(),
        hashed_password=hash_password(payload.password),
        role_name="traveler",
        is_active=True,
        is_verified=False,
    )
    db.add(user)
    db.flush()

    db.add(
        UserProfile(
            user_id=user.id,
            full_name=payload.full_name,
            home_city=payload.home_city or "Chennai",
            preferred_language=payload.preferred_language,
        )
    )
    db.add(UserPreference(user_id=user.id, favourite_modes=["train", "bus"]))
    db.add(
        Notification(
            user_id=user.id,
            title="Welcome to BON VOYAGE",
            message="One Journey. Every Possibility. Start comparing transport modes or ask the AI Travel Assistant.",
            category="info",
        )
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email, user.role_name)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "role": user.role_name,
            "full_name": payload.full_name,
            "is_verified": user.is_verified,
        },
    }


@router.post("/login", dependencies=[Depends(rate_limit_dependency(auth_rate_limiter))])
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated.",
        )

    token = create_access_token(user.id, user.email, user.role_name)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "role": user.role_name,
            "full_name": user.profile.full_name if user.profile else "Traveler",
            "is_verified": user.is_verified,
            "preferred_language": user.profile.preferred_language if user.profile else "en",
        },
    }


@router.post("/firebase")
def firebase_login(payload: FirebaseLoginRequest, db: Session = Depends(get_db)):
    if not (settings.FIREBASE_PROJECT_ID and settings.FIREBASE_CLIENT_EMAIL):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firebase authentication is not configured on this server. Please use email and password sign-in.",
        )
    decoded = verify_firebase_token_if_configured(payload.id_token)
    if not decoded or not decoded.get("email"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Firebase ID token.",
        )
    email = decoded["email"].lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            email=email,
            hashed_password=hash_password(decoded["uid"] + "_fb_managed"),
            firebase_uid=decoded["uid"],
            role_name="traveler",
            is_verified=bool(decoded.get("email_verified", False)),
        )
        db.add(user)
        db.flush()
        db.add(UserProfile(user_id=user.id, full_name=decoded.get("name", "Traveler")))
        db.add(UserPreference(user_id=user.id))
        db.commit()
        db.refresh(user)

    token = create_access_token(user.id, user.email, user.role_name)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "role": user.role_name,
            "full_name": user.profile.full_name if user.profile else "Traveler",
        },
    }


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest):
    return {
        "status": "notice",
        "message": (
            f"If an account exists for {payload.email}, password reset instructions require an "
            "SMTP mail integration. In local development, contact an administrator or configure SMTP."
        ),
        "email_delivery_configured": False,
    }


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest):
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Password reset token verification requires configured email delivery service.",
    )


@router.post("/verify-email")
def verify_email():
    return {
        "status": "pending_provider",
        "message": "Email verification delivery service is not configured in local environment.",
        "email_delivery_configured": False,
    }
