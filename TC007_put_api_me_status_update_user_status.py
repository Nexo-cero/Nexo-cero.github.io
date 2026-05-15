import requests

BASE_URL = "http://localhost:3000"
EMAIL = "teste2.0@example.com"  # Updated variable name
PASSWORD = "123456"
TIMEOUT = 30

def test_delete_authenticated_user_account():
    login_url = f"{BASE_URL}/api/login"
    me_url = f"{BASE_URL}/api/me"

    try:
        # Login to get JWT token
        login_payload = {
            "email": EMAIL,
            "password": PASSWORD
        }
        login_resp = requests.post(login_url, json=login_payload, timeout=TIMEOUT)
        assert login_resp.status_code == 200, f"Login failed with status code {login_resp.status_code} and body {login_resp.text}"

        login_data = login_resp.json()
        token = login_data.get("token")
        assert token, "JWT token not found in login response"

        headers = {
            "Authorization": f"Bearer {token}"
        }

        # Delete user account
        delete_resp = requests.delete(me_url, headers=headers, timeout=TIMEOUT)
        assert delete_resp.status_code in (200, 204), f"Account deletion failed with status code {delete_resp.status_code} and body {delete_resp.text}"

        # Verify user data is removed by attempting to get profile
        get_resp = requests.get(me_url, headers=headers, timeout=TIMEOUT)
        assert get_resp.status_code == 401 or get_resp.status_code == 404, f"User data not removed, GET /api/me returned {get_resp.status_code} with body {get_resp.text}"

    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_delete_authenticated_user_account()
