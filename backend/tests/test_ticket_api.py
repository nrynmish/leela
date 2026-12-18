from datetime import datetime, timezone

import pytest

from app.core.enums import UserRole
from app.models.user import User


@pytest.fixture
def ticket(client, auth_headers, users, project):
    response = client.post(
        "/tickets",
        headers=auth_headers(users["head"]),
        json={
            "title": "Calibrate IMU",
            "summary": "Re-run the calibration routine.",
            "project_id": project.id,
            "labels": ["sensors", "firmware"],
        },
    )

    assert response.status_code == 201, response.text

    return response.json()


def test_ticket_keys_increment(client, auth_headers, users, project, ticket):
    response = client.post(
        "/tickets",
        headers=auth_headers(users["admin"]),
        json={
            "title": "Second",
            "summary": "Second ticket",
            "project_id": project.id,
        },
    )

    assert ticket["key"] == "LEL-001"
    assert response.json()["key"] == "LEL-002"


def test_member_cannot_create_ticket(client, auth_headers, users, project):
    response = client.post(
        "/tickets",
        headers=auth_headers(users["member"]),
        json={
            "title": "Nope",
            "summary": "Nope",
            "project_id": project.id,
        },
    )

    assert response.status_code == 403


def test_list_tickets_includes_assignee(
    client, auth_headers, users, project
):
    client.post(
        "/tickets",
        headers=auth_headers(users["head"]),
        json={
            "title": "Assigned",
            "summary": "Assigned ticket",
            "project_id": project.id,
            "assignee_id": users["member"].id,
        },
    )

    response = client.get(
        "/tickets",
        headers=auth_headers(users["member"]),
    )

    assert response.status_code == 200
    assert response.json()[0]["assignee"] == {
        "id": users["member"].id,
        "name": "Test Member",
        "initials": "TM",
    }


def test_head_cannot_assign_outside_department(
    client, auth_headers, users, project, db
):
    outsider = User(
        roll_no="TEST/MEMBER/002",
        email="outsider@example.com",
        full_name="Out Sider",
        department="Mechanical",
        password_hash=users["member"].password_hash,
        role=UserRole.MEMBER,
    )
    db.add(outsider)
    db.commit()

    response = client.post(
        "/tickets",
        headers=auth_headers(users["head"]),
        json={
            "title": "Cross-dept",
            "summary": "Should fail",
            "project_id": project.id,
            "assignee_id": outsider.id,
        },
    )

    assert response.status_code == 403


def test_update_rejects_null_for_required_field(
    client, auth_headers, users, ticket
):
    response = client.patch(
        f"/tickets/{ticket['id']}",
        headers=auth_headers(users["head"]),
        json={"title": None},
    )

    assert response.status_code == 422


def test_update_allows_clearing_assignee(
    client, auth_headers, users, ticket
):
    response = client.patch(
        f"/tickets/{ticket['id']}",
        headers=auth_headers(users["head"]),
        json={"assignee_id": None, "priority": "high"},
    )

    assert response.status_code == 200, response.text
    assert response.json()["assignee"] is None
    assert response.json()["priority"] == "high"


def test_member_cannot_edit_ticket(client, auth_headers, users, ticket):
    response = client.patch(
        f"/tickets/{ticket['id']}",
        headers=auth_headers(users["member"]),
        json={"status": "done"},
    )

    assert response.status_code == 403


def test_delete_ticket_returns_no_content(
    client, auth_headers, users, ticket
):
    response = client.delete(
        f"/tickets/{ticket['id']}",
        headers=auth_headers(users["admin"]),
    )

    assert response.status_code == 204
    assert response.content == b""


def test_deleting_project_removes_its_tickets(
    client, auth_headers, users, project, ticket
):
    response = client.delete(
        f"/projects/{project.id}",
        headers=auth_headers(users["admin"]),
    )

    assert response.status_code == 204

    missing = client.get(
        f"/tickets/{ticket['id']}",
        headers=auth_headers(users["admin"]),
    )

    assert missing.status_code == 404


def test_head_cannot_delete_ticket_created_by_admin(
    client, auth_headers, users, project
):
    created = client.post(
        "/tickets",
        headers=auth_headers(users["admin"]),
        json={"title": "Admin's", "summary": "Admin ticket", "project_id": project.id},
    ).json()

    response = client.delete(
        f"/tickets/{created['id']}",
        headers=auth_headers(users["head"]),
    )

    assert response.status_code == 403


def test_member_cannot_review_own_submission(client, auth_headers, users, project):
    created = client.post(
        "/tickets",
        headers=auth_headers(users["head"]),
        json={
            "title": "Wire the e-stop",
            "summary": "Route the e-stop through the relay board.",
            "project_id": project.id,
            "assignee_id": users["member"].id,
        },
    )
    assert created.status_code == 201, created.text
    ticket_id = created.json()["id"]

    submitted = client.post(
        f"/tickets/{ticket_id}/submit-review",
        headers=auth_headers(users["member"]),
        json={},
    )
    assert submitted.status_code == 200, submitted.text
    assert submitted.json()["status"] == "review"

    self_review = client.post(
        f"/tickets/{ticket_id}/review",
        headers=auth_headers(users["member"]),
        json={"decision": "approve"},
    )
    assert self_review.status_code == 403

    review = client.post(
        f"/tickets/{ticket_id}/review",
        headers=auth_headers(users["head"]),
        json={"decision": "approve"},
    )
    assert review.status_code == 200, review.text
    assert review.json()["status"] == "done"


def test_reassigning_replaces_the_assignee(client, auth_headers, users, project, db):
    other = User(
        roll_no="TEST/MEMBER/009",
        email="member9@example.com",
        full_name="Second Member",
        department=users["head"].department,
        password_hash=users["member"].password_hash,
        role=UserRole.MEMBER,
    )
    db.add(other)
    db.commit()

    created = client.post(
        "/tickets",
        headers=auth_headers(users["head"]),
        json={
            "title": "Tune the PID loop",
            "summary": "Reduce overshoot on the drive motors.",
            "project_id": project.id,
            "assignee_id": users["member"].id,
        },
    )
    assert created.status_code == 201, created.text

    response = client.patch(
        f"/tickets/{created.json()['id']}",
        headers=auth_headers(users["head"]),
        json={"assignee_id": other.id},
    )

    assert response.status_code == 200, response.text
    assert [a["id"] for a in response.json()["assignees"]] == [other.id]
    assert response.json()["assignee"]["id"] == other.id


def test_moving_a_deadline_records_history(client, auth_headers, users, ticket):
    response = client.patch(
        f"/tickets/{ticket['id']}/deadline",
        headers=auth_headers(users["head"]),
        json={"deadline": "2099-02-01T04:30:00Z", "reason": "Parts delayed"},
    )

    assert response.status_code == 200, response.text
    assert datetime.fromisoformat(response.json()["deadline"]) == datetime(
        2099, 2, 1, 4, 30, tzinfo=timezone.utc
    )
    history = response.json()["deadline_history"]
    assert len(history) == 1
    assert history[0]["reason"] == "Parts delayed"

    past = client.patch(
        f"/tickets/{ticket['id']}/deadline",
        headers=auth_headers(users["head"]),
        json={"deadline": "2001-01-01T00:00:00Z"},
    )
    assert past.status_code == 400
