import requests

def test_post_api_login_user_login_with_valid_credentials():
    base_url = "http://localhost:3000"
    login_endpoint = "/api/login"
    url = f"{base_url}{login_endpoint}"

    payload = {
        "username": "teste2.0",
        "password": "123456"
    }

    headers = {
        "Content-Type": "application/json"
    }

    try:
        response = requests.post(url, json=payload, headers=headers, timeout=30)
    except requests.exceptions.RequestException as e:
        assert False, f"Request to login endpoint failed: {e}"

    assert response.status_code == 200, f"Expected status code 200, got {response.status_code}"

    try:
        json_data = response.json()
    except ValueError:
        assert False, "Response is not valid JSON"

    assert "token" in json_data, "JWT token not found in response"
    assert isinstance(json_data["token"], str) and len(json_data["token"]) > 0, "Token is empty or invalid"


test_post_api_login_user_login_with_valid_credentials()