import requests

BASE_URL = "http://localhost:3000"
TIMEOUT = 30


def test_post_api_resend_code_resend_email_verification_code():
    url = f"{BASE_URL}/api/resend-code"
    headers = {
        "Content-Type": "application/json"
    }
    # According to the PRD, no auth required and payload should contain 'email'
    payload = {
        "email": "teste2.0@example.com"
    }
    try:
        response = requests.post(url, headers=headers, json=payload, timeout=TIMEOUT)
        assert response.status_code == 200, f"Expected status code 200 but got {response.status_code}"
        json_response = response.json()
        assert "message" in json_response or "success" in json_response, "Response does not contain success confirmation"
    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_post_api_resend_code_resend_email_verification_code()