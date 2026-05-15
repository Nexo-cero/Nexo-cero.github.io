import requests

BASE_URL = "http://localhost:3000"
LOGIN_ENDPOINT = "/api/login"
DELETE_ME_ENDPOINT = "/api/me"

ADMIN_EMAIL = "admin@boscasexpress.com"
ADMIN_PASSWORD = "1234"
TIMEOUT = 30

def test_delete_api_me_delete_authenticated_user_account():
    token = None
    headers = {}
    # Step 1: Authenticate to get JWT token
    try:
        login_resp = requests.post(
            BASE_URL + LOGIN_ENDPOINT,
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
            timeout=TIMEOUT
        )
        assert login_resp.status_code == 200, f"Login failed with status {login_resp.status_code}"
        login_data = login_resp.json()
        assert "token" in login_data, "Login response missing token"
        token = login_data["token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Step 2: Delete the authenticated user account
        delete_resp = requests.delete(
            BASE_URL + DELETE_ME_ENDPOINT,
            headers=headers,
            timeout=TIMEOUT
        )
        # Expecting 200 or 204 for successful deletion
        assert delete_resp.status_code in (200, 204), f"Delete failed with status {delete_resp.status_code}"

        # Step 3: Verify user is deleted by attempting to get profile (should fail)
        get_resp = requests.get(
            BASE_URL + DELETE_ME_ENDPOINT,
            headers=headers,
            timeout=TIMEOUT
        )
        # After deletion, token likely invalid or user missing, expect failure (e.g. 401 or 404)
        assert get_resp.status_code in (401, 404), f"User profile retrieval after deletion should fail, got {get_resp.status_code}"

    finally:
        # No cleanup required as the user is deleted by test
        pass

test_delete_api_me_delete_authenticated_user_account()