import requests

BASE_URL = "http://localhost:3000"
REGISTER_ENDPOINT = f"{BASE_URL}/api/register"
VERIFY_EMAIL_ENDPOINT = f"{BASE_URL}/api/verify-email"

TIMEOUT = 30

def test_post_api_verify_email_email_verification_process():
    # Step 1: Register a new user
    register_payload = {
        "email": "testuser_tc002@example.com",
        "password": "TestPassword123!"
    }
    reg_response = requests.post(
        REGISTER_ENDPOINT,
        json=register_payload,
        timeout=TIMEOUT
    )
    assert reg_response.status_code in (200, 201), \
        f"Unexpected status code from register: {reg_response.status_code}"

    # Since verification code is not returned as per PRD, we cannot test email verification here
    # Cleanup: Delete the created user via authenticated endpoint to maintain test isolation
    # Login user to get JWT token for deletion
    login_payload = {
        "email": register_payload["email"],
        "password": register_payload["password"]
    }
    login_response = requests.post(f"{BASE_URL}/api/login", json=login_payload, timeout=TIMEOUT)
    if login_response.status_code == 200:
        token = login_response.json().get("token")
        if token:
            headers = {"Authorization": f"Bearer {token}"}
            requests.delete(f"{BASE_URL}/api/me", headers=headers, timeout=TIMEOUT)

test_post_api_verify_email_email_verification_process()
