import requests

BASE_URL = "http://localhost:3000"
EMAIL = "teste2.0@example.com"
PASSWORD = "123456"
TIMEOUT = 30

def test_tc005_get_authenticated_user_profile():
    # Login to get token
    login_url = f"{BASE_URL}/api/login"
    login_payload = {"email": EMAIL, "password": PASSWORD}
    try:
        login_response = requests.post(login_url, json=login_payload, timeout=TIMEOUT)
        login_response.raise_for_status()
        token = login_response.json().get("token")
        assert token is not None and isinstance(token, str) and len(token) > 0, "No token in login response"
    except requests.RequestException as e:
        assert False, f"Login request failed: {e}"

    # Use token to get the authenticated user profile
    me_url = f"{BASE_URL}/api/me"
    headers = {"Authorization": f"Bearer {token}"}
    try:
        me_response = requests.get(me_url, headers=headers, timeout=TIMEOUT)
        me_response.raise_for_status()
        data = me_response.json()
        # Validate expected fields in user profile, at least username
        assert isinstance(data, dict), "Profile response is not a JSON object"
        assert data.get("username") == EMAIL, "Username in profile does not match authenticated user"
    except requests.RequestException as e:
        assert False, f"Get profile request failed: {e}"

test_tc005_get_authenticated_user_profile()
