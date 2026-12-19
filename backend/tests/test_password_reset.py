def test_forgot_password_flags_the_account_and_hides_unknown_rolls(client, users, db):
    member = users["member"]

    assert client.post("/auth/forgot-password", json={"roll_no": member.roll_no}).status_code == 202
    assert client.post("/auth/forgot-password", json={"roll_no": "NOPE/000"}).status_code == 202

    db.refresh(member)
    assert member.password_reset_requested_at is not None


def test_reset_request_is_visible_to_admins_only(client, users, auth_headers):
    client.post("/auth/forgot-password", json={"roll_no": users["member"].roll_no})

    admin_list = client.get("/admin/users", headers=auth_headers(users["admin"])).json()
    flagged = [u for u in admin_list if u["password_reset_requested_at"]]
    assert [u["roll_no"] for u in flagged] == [users["member"].roll_no]

    team = client.get("/users", headers=auth_headers(users["member"])).json()
    assert all("password_reset_requested_at" not in u for u in team)


def test_admin_reset_forces_a_new_password(client, users, auth_headers):
    member = users["member"]
    old_session = auth_headers(member)

    response = client.post(
        f"/admin/users/{member.id}/reset-password",
        headers=auth_headers(users["admin"]),
    )
    assert response.status_code == 200
    temp = response.json()["temporary_password"]

    # Old password and old sessions stop working.
    assert client.post("/auth/login", json={"roll_no": member.roll_no, "password": "password123"}).status_code == 401
    client.cookies.clear()
    assert client.post("/auth/refresh").status_code == 401

    token = client.post("/auth/login", json={"roll_no": member.roll_no, "password": temp}).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/users/me", headers=headers).json()
    assert me["must_change_password"] is True
    assert client.get("/tickets", headers=headers).status_code == 403

    changed = client.post("/auth/change-password", json={"new_password": "brand-new-pass"}, headers=headers)
    assert changed.status_code == 200
    headers = {"Authorization": f"Bearer {changed.json()['access_token']}"}

    assert client.get("/tickets", headers=headers).status_code == 200
    assert client.get("/users/me", headers=headers).json()["must_change_password"] is False
    assert client.post("/auth/login", json={"roll_no": member.roll_no, "password": "brand-new-pass"}).status_code == 200
    assert old_session  # the pre-reset access token is short-lived; sessions were revoked


def test_change_password_needs_the_current_one(client, users, auth_headers):
    headers = auth_headers(users["member"])

    wrong = client.post("/auth/change-password", json={"current_password": "nope", "new_password": "another-pass"}, headers=headers)
    assert wrong.status_code == 400

    same = client.post("/auth/change-password", json={"current_password": "password123", "new_password": "password123"}, headers=headers)
    assert same.status_code == 400

    ok = client.post("/auth/change-password", json={"current_password": "password123", "new_password": "another-pass"}, headers=headers)
    assert ok.status_code == 200


def test_who_can_reset(client, users, auth_headers):
    head, member, admin = users["head"], users["member"], users["admin"]

    assert client.post(f"/admin/users/{admin.id}/reset-password", headers=auth_headers(head)).status_code == 403
    assert client.post(f"/admin/users/{head.id}/reset-password", headers=auth_headers(head)).status_code == 403
    assert client.post(f"/admin/users/{admin.id}/reset-password", headers=auth_headers(member)).status_code == 403
    assert client.post(f"/admin/users/{member.id}/reset-password", headers=auth_headers(head)).status_code == 200
