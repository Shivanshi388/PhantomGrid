import getpass

from sqlalchemy.orm import Session

from app.core.auth import hash_password
from app.core.database import Base, engine, SessionLocal, ensure_user_name_column
from app.models import User

Base.metadata.create_all(bind=engine)
ensure_user_name_column()

db: Session = SessionLocal()

try:
    existing_admin = db.query(User).filter(User.role == "Admin").first()

    if existing_admin:
        print(f"An Admin account already exists: {existing_admin.email}")
        print("No account was changed.")
    else:
        email = input("Admin email: ").strip().lower()
        password = getpass.getpass("Admin password: ")
        confirm = getpass.getpass("Confirm password: ")

        if not email or "@" not in email:
            raise ValueError("Enter a valid email address.")

        if len(password) < 12:
            raise ValueError("Password must contain at least 12 characters.")

        if password != confirm:
            raise ValueError("Passwords do not match.")

        if db.query(User).filter(User.email == email).first():
            raise ValueError("This email already exists.")

        admin = User(
            email=email,
            password_hash=hash_password(password),
            role="Admin",
            is_active=True,
        )

        db.add(admin)
        db.commit()

        print(f"Admin account created successfully: {email}")

finally:
    db.close()
