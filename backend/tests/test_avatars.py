PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 64


def test_upload_show_and_remove_a_photo(client, users, auth_headers):
    member = users["member"]
    headers = auth_headers(member)

    me = client.put("/users/me/avatar", content=PNG, headers=headers)
    assert me.status_code == 200
    version = me.json()["avatar_version"]
    assert version

    photo = client.get(f"/users/{member.id}/avatar?v={version}")
    assert photo.status_code == 200
    assert photo.headers["content-type"] == "image/png"
    assert "immutable" in photo.headers["cache-control"]
    assert photo.content == PNG

    team = client.get("/users", headers=headers).json()
    assert next(u for u in team if u["id"] == member.id)["avatar_version"] == version

    replaced = client.put("/users/me/avatar", content=JPEG, headers=headers).json()
    assert client.get(f"/users/{member.id}/avatar").headers["content-type"] == "image/jpeg"
    assert replaced["avatar_version"] >= version

    gone = client.delete("/users/me/avatar", headers=headers)
    assert gone.json()["avatar_version"] is None
    assert client.get(f"/users/{member.id}/avatar").status_code == 404


def test_rejects_non_images_and_big_files(client, users, auth_headers):
    headers = auth_headers(users["member"])

    assert client.put("/users/me/avatar", content=b"<svg onload=alert(1)>", headers=headers).status_code == 400
    assert client.put("/users/me/avatar", content=PNG + b"\x00" * (600 * 1024), headers=headers).status_code == 413
    assert client.put("/users/me/avatar", content=PNG).status_code in (401, 403)


def test_no_photo_is_404(client, users):
    assert client.get(f"/users/{users['admin'].id}/avatar").status_code == 404
