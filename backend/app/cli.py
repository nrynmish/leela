"""Command-line account management.

Registration over the API is admin-only, so the first admin is created
here:

    python -m app.cli create-user --role admin --roll-no ADMIN/001 \\
        --name "Team Captain" --email captain@example.com --department Software
"""

import argparse
import getpass
import sys

from pydantic import ValidationError
from sqlalchemy import or_, select

from app.core.enums import UserRole
from app.db.database import SessionLocal
from app.models.user import User
from app.schemas.user import UserCreate
from app.services import sessions
from app.services.security import hash_password


def create_user(args: argparse.Namespace) -> int:
    password = getpass.getpass("Password (8+ characters): ")

    if password != getpass.getpass("Repeat password: "):
        print("Passwords don't match.", file=sys.stderr)
        return 1

    try:
        data = UserCreate(
            roll_no=args.roll_no,
            email=args.email,
            full_name=args.name,
            department=args.department,
            role=UserRole(args.role),
            password=password,
        )
    except ValidationError as error:
        print(error, file=sys.stderr)
        return 1

    with SessionLocal() as db:
        if db.scalar(
            select(User).where(
                or_(User.roll_no == data.roll_no, User.email == data.email)
            )
        ):
            print("That roll number or email is already in use.", file=sys.stderr)
            return 1

        user = User(
            roll_no=data.roll_no,
            email=data.email,
            full_name=data.full_name,
            department=data.department,
            role=data.role,
            password_hash=hash_password(data.password),
        )
        db.add(user)
        db.commit()

        print(f"Created {data.role.value} {data.full_name} ({data.roll_no}).")

    return 0


def revoke_sessions(args: argparse.Namespace) -> int:
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.roll_no == args.roll_no))

        if not user:
            print("No user with that roll number.", file=sys.stderr)
            return 1

        sessions.revoke_all(db, user.id)
        print(f"Signed {user.full_name} out of every device.")

    return 0


def main() -> int:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    commands = parser.add_subparsers(dest="command", required=True)

    create = commands.add_parser("create-user", help="add an account")
    create.add_argument("--roll-no", required=True)
    create.add_argument("--name", required=True)
    create.add_argument("--email", required=True)
    create.add_argument("--department", required=True)
    create.add_argument(
        "--role",
        choices=[role.value for role in UserRole],
        default=UserRole.MEMBER.value,
    )
    create.set_defaults(run=create_user)

    revoke = commands.add_parser(
        "revoke-sessions",
        help="sign a user out everywhere (e.g. after a lost laptop)",
    )
    revoke.add_argument("--roll-no", required=True)
    revoke.set_defaults(run=revoke_sessions)

    args = parser.parse_args()
    return args.run(args)


if __name__ == "__main__":
    sys.exit(main())
