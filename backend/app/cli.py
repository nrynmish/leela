"""Command-line account management, run against DATABASE_URL.

    python -m app.cli list-users
    python -m app.cli set-password --roll-no ADMIN/001
    python -m app.cli create-user --role admin --roll-no ADMIN/001 \\
        --name "Team Captain" --email captain@example.com --department Software
    python -m app.cli revoke-sessions --roll-no ADMIN/001

Passwords are typed at a hidden prompt, never passed as arguments.
"""

import argparse
import getpass
import sys

from pydantic import ValidationError
from sqlalchemy import or_, select

from app.core.enums import UserRole, UserStatus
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
            role=UserRole(args.role),
            status=UserStatus.APPROVED,
            password_hash=hash_password(data.password),
        )
        db.add(user)
        db.commit()

        print(f"Created {args.role} {data.full_name} ({data.roll_no}).")

    return 0


def ask_new_password() -> str | None:
    password = getpass.getpass("New password (8+ characters): ")

    if len(password) < 8:
        print("Use at least 8 characters.", file=sys.stderr)
        return None

    if password != getpass.getpass("Repeat password: "):
        print("Passwords don't match.", file=sys.stderr)
        return None

    return password


def set_password(args: argparse.Namespace) -> int:
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.roll_no == args.roll_no))

        if not user:
            print("No user with that roll number. Try list-users.", file=sys.stderr)
            return 1

        print(f"Setting a new password for {user.full_name} ({user.roll_no}).")
        password = ask_new_password()

        if password is None:
            return 1

        user.password_hash = hash_password(password)
        db.commit()

        # Anyone signed in with the old password is signed out.
        sessions.revoke_all(db, user.id)
        print("Password changed. Sign in with the new one.")

    return 0


def list_users(args: argparse.Namespace) -> int:
    with SessionLocal() as db:
        query = select(User).order_by(User.role, User.full_name)

        if args.role:
            query = query.where(User.role == UserRole(args.role))

        for user in db.scalars(query):
            print(
                f"{user.roll_no:<16} {user.role.value:<7} "
                f"{user.status.value:<9} {user.full_name}"
            )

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
    create.add_argument(
        "--department",
        default="Leadership",
        help="team; admins act across all teams, so it's only a label for them",
    )
    create.add_argument(
        "--role",
        choices=[role.value for role in UserRole],
        default=UserRole.MEMBER.value,
    )
    create.set_defaults(run=create_user)

    passwd = commands.add_parser(
        "set-password",
        help="set a new password for a user (prompts for it)",
    )
    passwd.add_argument("--roll-no", required=True)
    passwd.set_defaults(run=set_password)

    users = commands.add_parser("list-users", help="show roll numbers and roles")
    users.add_argument("--role", choices=[role.value for role in UserRole])
    users.set_defaults(run=list_users)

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
