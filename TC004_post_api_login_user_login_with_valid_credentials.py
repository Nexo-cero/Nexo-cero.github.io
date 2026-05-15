import requests

BASE_URL = "http://localhost:3000"
TIMEOUT = 30

def test_post_api_login_user_login_with_credentials():
    url = f"{BASE_URL}/api/login"
    payload = {
        "email": "admin@boscasexpress.com",
        "password": "1234"
    }
    headers = {
        "Content-Type": "application/json"
    }
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=TIMEOUT)
    except requests.RequestException as e:
        assert False, f"Request to {url} failed: {e}"
    assert response.status_code == 200, f"Expected status code 200 but got {response.status_code}"
    json_response = response.json()
    assert "token" in json_response and isinstance(json_response["token"], str) and len(json_response["token"]) > 0, "JWT token not found or invalid in the response"

test_post_api_login_user_login_with_credentials()