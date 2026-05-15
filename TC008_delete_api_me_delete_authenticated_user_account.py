import requests

BASE_URL = "http://localhost:3000"
LOGIN_URL = f"{BASE_URL}/api/login"
STATUS_URL = f"{BASE_URL}/api/me/status"
TIMEOUT = 30

def test_put_api_me_status_update_user_status():
    # Authenticate and get JWT token
    login_payload = {
        "email": "admin@boscasexpress.com",
        "password": "1234"
    }
    try:
        login_response = requests.post(LOGIN_URL, json=login_payload, timeout=TIMEOUT)
        assert login_response.status_code == 200, f"Login failed with status code {login_response.status_code}"
        login_data = login_response.json()
        assert "token" in login_data and login_data["token"], "No token found in login response"
        token = login_data["token"]
    except Exception as e:
        assert False, f"Authentication failed: {e}"

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }

    # Update user status payload with probable accepted value
    update_payload = {
        "status": "available"
    }

    try:
        put_response = requests.put(STATUS_URL, json=update_payload, headers=headers, timeout=TIMEOUT)
        assert put_response.status_code == 200, f"Status update failed with status code {put_response.status_code}"
        put_data = put_response.json()
        assert "status" in put_data, "Response does not contain 'status'"
        assert put_data["status"] == update_payload["status"], "Status in response does not match update payload"
    except Exception as e:
        assert False, f"PUT /api/me/status failed: {e}"

test_put_api_me_status_update_user_status()
