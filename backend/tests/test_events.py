"""Team calendar: who sees, adds and changes events."""

import pytest

from app.models.user import User
from app.core.enums import UserRole


def event_body(**overrides):
    body = {
        "title": "Field test",
        "category": "testing",
        "starts_at": "2027-01-10T09:00:00+05:30",
        "ends_at": "2027-01-10T12:00:00+05:30",
    }
    body.update(overrides)
    return body


@pytest.fixture
def outsider(db, users):
    """A member of another department."""
    user = User(
        roll_no="TEST/OTHER/001",
        email="other@example.com",
        full_name="Other Member",
        department="Mechanical",
        password_hash=users["member"].password_hash,
        role=UserRole.MEMBER,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def titles(client, headers, **params):
    response = client.get("/events", headers=headers, params=params)
    assert response.status_code == 200, response.text
    return [e["title"] for e in response.json()]


def test_members_cannot_add_events(client, users, auth_headers):
    response = client.post("/events", json=event_body(), headers=auth_headers(users["member"]))
    assert response.status_code == 403


def test_audience_decides_who_sees_an_event(client, users, outsider, auth_headers):
    admin = auth_headers(users["admin"])
    for title, audience, department in [
        ("All hands", "everyone", None),
        ("Testing sync", "department", "Testing"),
        ("Leads sync", "leads", None),
    ]:
        response = client.post(
            "/events",
            json=event_body(title=title, audience=audience, department=department),
            headers=admin,
        )
        assert response.status_code == 201, response.text

    assert titles(client, admin) == ["All hands", "Testing sync", "Leads sync"]
    assert titles(client, auth_headers(users["head"])) == ["All hands", "Testing sync", "Leads sync"]
    assert titles(client, auth_headers(users["member"])) == ["All hands", "Testing sync"]
    assert titles(client, auth_headers(outsider)) == ["All hands"]


def test_heads_only_target_their_own_department(client, users, auth_headers):
    head = auth_headers(users["head"])
    other = client.post(
        "/events", json=event_body(audience="department", department="Mechanical"), headers=head
    )
    assert other.status_code == 403
    own = client.post(
        "/events", json=event_body(audience="department", department="Testing"), headers=head
    )
    assert own.status_code == 201


def test_heads_change_only_their_own_events(client, users, auth_headers):
    admin_event = client.post("/events", json=event_body(), headers=auth_headers(users["admin"])).json()
    head = auth_headers(users["head"])
    own = client.post("/events", json=event_body(title="Mine"), headers=head).json()

    assert client.patch(f"/events/{admin_event['id']}", json={"title": "x"}, headers=head).status_code == 403
    assert client.delete(f"/events/{admin_event['id']}", headers=head).status_code == 403

    renamed = client.patch(f"/events/{own['id']}", json={"title": "Renamed"}, headers=head)
    assert renamed.status_code == 200
    assert renamed.json()["title"] == "Renamed"
    assert client.delete(f"/events/{own['id']}", headers=head).status_code == 204


def test_members_cannot_change_events(client, users, auth_headers):
    event = client.post("/events", json=event_body(), headers=auth_headers(users["admin"])).json()
    member = auth_headers(users["member"])
    assert client.patch(f"/events/{event['id']}", json={"title": "x"}, headers=member).status_code == 403
    assert client.delete(f"/events/{event['id']}", headers=member).status_code == 403


def test_hidden_events_look_missing(client, users, outsider, auth_headers):
    event = client.post(
        "/events",
        json=event_body(audience="leads"),
        headers=auth_headers(users["admin"]),
    ).json()
    response = client.delete(f"/events/{event['id']}", headers=auth_headers(outsider))
    assert response.status_code == 404


def test_range_and_category_filters(client, users, auth_headers):
    admin = auth_headers(users["admin"])
    client.post("/events", json=event_body(title="Jan test"), headers=admin)
    client.post(
        "/events",
        json=event_body(
            title="Feb meet",
            category="meeting",
            starts_at="2027-02-03T18:00:00+05:30",
            ends_at=None,
        ),
        headers=admin,
    )

    assert titles(client, admin, start="2027-02-01T00:00:00+05:30", end="2027-03-01T00:00:00+05:30") == ["Feb meet"]
    assert titles(client, admin, category=["testing"]) == ["Jan test"]
    assert titles(client, admin, category=["testing", "meeting"]) == ["Jan test", "Feb meet"]


def test_event_validation(client, users, auth_headers):
    admin = auth_headers(users["admin"])
    backwards = event_body(ends_at="2027-01-10T08:00:00+05:30")
    assert client.post("/events", json=backwards, headers=admin).status_code == 422
    no_dept = event_body(audience="department")
    assert client.post("/events", json=no_dept, headers=admin).status_code == 422
    naive = event_body(starts_at="2027-01-10T09:00:00", ends_at=None)
    assert client.post("/events", json=naive, headers=admin).status_code == 422
    bad_category = event_body(category="party")
    assert client.post("/events", json=bad_category, headers=admin).status_code == 422


def test_deleting_a_user_keeps_their_events(client, users, auth_headers):
    head_event = client.post("/events", json=event_body(), headers=auth_headers(users["head"])).json()
    admin = auth_headers(users["admin"])
    assert client.delete(f"/admin/users/{users['head'].id}", headers=admin).status_code == 204
    events = client.get("/events", headers=admin).json()
    assert [e["id"] for e in events] == [head_event["id"]]
    assert events[0]["created_by"] is None
