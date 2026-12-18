from app.core.config import settings
from app.core.enums import UserStatus

COOKIE = settings.REFRESH_COOKIE_NAME


def sign_in(client, user):
    response = client.post(
        "/auth/login",
        json={"roll_no": user.roll_no, "password": "password123"},
    )
    assert response.status_code == 200, response.text
    return response


def test_login_sets_httponly_refresh_cookie(client, users):
    response = sign_in(client, users["member"])

    assert "refresh_token" not in response.json()
    assert response.json()["access_token"]

    cookie = response.headers["set-cookie"]
    assert cookie.startswith(f"{COOKIE}=")
    assert "HttpOnly" in cookie
    assert "SameSite=strict" in cookie


def test_login_rejects_wrong_password(client, users):
    response = client.post(
        "/auth/login",
        json={"roll_no": users["member"].roll_no, "password": "wrong-password"},
    )

    assert response.status_code == 401


def test_refresh_token_cannot_be_used_as_access_token(client, users):
    sign_in(client, users["member"])

    response = client.get(
        "/users/me",
        headers={"Authorization": f"Bearer {client.cookies[COOKIE]}"},
    )

    assert response.status_code == 401


def test_refresh_rotates_cookie_and_issues_access_token(client, users):
    sign_in(client, users["member"])
    first = client.cookies[COOKIE]

    response = client.post("/auth/refresh")

    assert response.status_code == 200
    assert client.cookies[COOKIE] != first

    me = client.get(
        "/users/me",
        headers={"Authorization": f"Bearer {response.json()['access_token']}"},
    )
    assert me.json()["id"] == users["member"].id


def test_refresh_without_cookie_is_rejected(client, users):
    assert client.post("/auth/refresh").status_code == 401


def test_refresh_rejects_access_token_in_cookie(client, login, users):
    client.cookies.set(COOKIE, login(users["member"]))

    assert client.post("/auth/refresh").status_code == 401


def test_concurrent_refresh_within_grace_window_is_allowed(client, users):
    sign_in(client, users["member"])
    old = client.cookies[COOKIE]

    assert client.post("/auth/refresh").status_code == 200

    # A second tab still holding the old cookie refreshes moments later.
    client.cookies.set(COOKIE, old)
    assert client.post("/auth/refresh").status_code == 200


def test_reused_refresh_token_revokes_every_session(
    client, users, monkeypatch
):
    monkeypatch.setattr(settings, "REFRESH_REUSE_GRACE_SECONDS", 0)

    sign_in(client, users["member"])
    stolen = client.cookies[COOKIE]

    assert client.post("/auth/refresh").status_code == 200
    legitimate = client.cookies[COOKIE]

    # The stolen, already-rotated token comes back.
    client.cookies.set(COOKIE, stolen)
    assert client.post("/auth/refresh").status_code == 401

    # ...which also ends the legitimate session.
    client.cookies.set(COOKIE, legitimate)
    assert client.post("/auth/refresh").status_code == 401


def test_logout_revokes_refresh_token(client, users):
    sign_in(client, users["member"])
    token = client.cookies[COOKIE]

    response = client.post("/auth/logout")

    assert response.status_code == 204
    assert f'{COOKIE}=""' in response.headers["set-cookie"]

    client.cookies.set(COOKIE, token)
    assert client.post("/auth/refresh").status_code == 401


def test_logout_everywhere_revokes_all_sessions(
    client, users, auth_headers
):
    sign_in(client, users["member"])
    first_device = client.cookies[COOKIE]
    sign_in(client, users["member"])

    response = client.post(
        "/auth/logout-everywhere",
        headers=auth_headers(users["member"]),
    )
    assert response.status_code == 204

    client.cookies.set(COOKIE, first_device)
    assert client.post("/auth/refresh").status_code == 401


NEW_USER = {
    "roll_no": "25/ME/007",
    "email": "new@example.com",
    "full_name": "New Person",
    "password": "a-long-password",
    "department": "Mechanical",
}


def test_self_registration_is_pending_until_approved(
    client, users, auth_headers
):
    response = client.post("/auth/register", json=NEW_USER)

    assert response.status_code == 201
    assert response.json()["role"] == "member"
    assert response.json()["status"] == "pending"

    login = client.post(
        "/auth/login",
        json={"roll_no": NEW_USER["roll_no"], "password": NEW_USER["password"]},
    )
    assert login.status_code == 403
    assert COOKIE not in login.cookies

    approve = client.patch(
        f"/admin/registrations/{response.json()['id']}/approve",
        headers=auth_headers(users["admin"]),
    )
    assert approve.status_code == 200

    login = client.post(
        "/auth/login",
        json={"roll_no": NEW_USER["roll_no"], "password": NEW_USER["password"]},
    )
    assert login.status_code == 200


def test_unapproved_user_loses_api_and_refresh(client, users, db):
    member = users["member"]
    headers = {"Authorization": f"Bearer {sign_in(client, member).json()['access_token']}"}

    member.status = UserStatus.REJECTED
    db.commit()

    assert client.get("/users/me", headers=headers).status_code == 403
    assert client.post("/auth/refresh").status_code == 401


def test_cron_requires_secret(client, monkeypatch):
    monkeypatch.setattr(settings, "CRON_SECRET", "s" * 32)

    assert client.get("/cron/expire-overdue-tickets").status_code == 401
    assert (
        client.get(
            "/cron/expire-overdue-tickets",
            headers={"Authorization": "Bearer wrong"},
        ).status_code
        == 401
    )

    response = client.get(
        "/cron/expire-overdue-tickets",
        headers={"Authorization": "Bearer " + "s" * 32},
    )
    assert response.status_code == 200
    assert response.json()["expired"] == []


def test_cron_disabled_without_secret(client, monkeypatch):
    monkeypatch.setattr(settings, "CRON_SECRET", None)

    assert client.get("/cron/expire-overdue-tickets").status_code == 503


def test_logout_also_ends_recently_rotated_tokens(client, users):
    sign_in(client, users["member"])
    before_rotation = client.cookies[COOKIE]

    assert client.post("/auth/refresh").status_code == 200
    assert client.post("/auth/logout").status_code == 204

    # Still inside the grace window, but the session was ended on purpose.
    client.cookies.set(COOKIE, before_rotation)
    assert client.post("/auth/refresh").status_code == 401


def test_logout_ends_whole_rotation_chain(client, users):
    sign_in(client, users["member"])
    oldest = client.cookies[COOKIE]

    for _ in range(3):
        assert client.post("/auth/refresh").status_code == 200

    assert client.post("/auth/logout").status_code == 204

    client.cookies.set(COOKIE, oldest)
    assert client.post("/auth/refresh").status_code == 401
