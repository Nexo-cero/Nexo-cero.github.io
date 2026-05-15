import requests
from requests.auth import HTTPBasicAuth

BASE_URL = "http://localhost:3000"

def test_post_api_register_user_registration_with_email_verification():
    url = f"{BASE_URL}/api/register"
    # Example user data for registration
    payload = {
        "email": "testuser_email_verif@example.com",
        "password": "TestPassword123!",
        "name": "Test User"
    }
    headers = {
        "Content-Type": "application/json"
    }
    # According to PRD, no auth required on /api/register, but instructions specify basic token auth
    auth = HTTPBasicAuth("teste2.0", "123456")

    try:
        response = requests.post(url, json=payload, headers=headers, auth=auth, timeout=30)
        # The user should register successfully
        assert response.status_code == 201 or response.status_code == 200, f"Unexpected status code: {response.status_code}"
        data = response.json()
        # Check if response contains expected fields, such as verification code sent indicator or user id/email
        assert "email" in data and data["email"] == payload["email"], "Response missing or mismatched email"
        # Some indication that email verification code was sent
        assert "message" in data or "verification" in data, "Response missing verification indicator"

    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_post_api_register_user_registration_with_email_verification()