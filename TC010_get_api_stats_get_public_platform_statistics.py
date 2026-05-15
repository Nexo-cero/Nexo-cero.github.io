import requests
from requests.auth import HTTPBasicAuth

BASE_URL = "http://localhost:3000"
USERNAME = "teste2.0"
PASSWORD = "123456"
TIMEOUT = 30

def test_post_api_requests_create_new_job_request():
    # Login to get JWT token
    login_url = f"{BASE_URL}/api/login"
    login_payload = {
        "username": USERNAME,
        "password": PASSWORD
    }
    try:
        login_resp = requests.post(login_url, json=login_payload, timeout=TIMEOUT)
        assert login_resp.status_code == 200, f"Login failed with status {login_resp.status_code}"
        login_data = login_resp.json()
        assert "token" in login_data and isinstance(login_data["token"], str) and login_data["token"], "Token missing or invalid in login response"
        token = login_data["token"]

        # Create a new job request using the POST /api/requests endpoint
        create_url = f"{BASE_URL}/api/requests"
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        # Example payload for creating a job request, since no schema given, use a plausible minimal example
        payload = {
            "title": "Test Job Request",
            "description": "Test description for job request",
            "category": "Test Category",
            "location": "Bocas del Toro",
            "salary": 1000,
            "start_date": "2024-07-01",
            "end_date": "2024-07-31"
        }

        resp = requests.post(create_url, headers=headers, json=payload, timeout=TIMEOUT)
        assert resp.status_code == 201 or resp.status_code == 200, f"Job request creation failed with status {resp.status_code}"
        resp_data = resp.json()
        # Check expected fields in response
        assert "id" in resp_data, "Response missing job request id"
        assert resp_data.get("title") == payload["title"], "Title mismatch"
        assert resp_data.get("description") == payload["description"], "Description mismatch"
        assert resp_data.get("category") == payload["category"], "Category mismatch"
        assert resp_data.get("location") == payload["location"], "Location mismatch"

        job_request_id = resp_data["id"]
    finally:
        # Clean up: delete the created job request if creation was successful
        try:
            headers = {"Authorization": f"Bearer {token}"} if 'token' in locals() else {}
            if 'job_request_id' in locals() and job_request_id:
                delete_url = f"{BASE_URL}/api/requests/{job_request_id}"
                delete_resp = requests.delete(delete_url, headers=headers, timeout=TIMEOUT)
                # Accept 200 or 204 as successful deletion
                assert delete_resp.status_code in (200, 204), f"Failed to delete job request with status {delete_resp.status_code}"
        except Exception as e:
            # Log or pass cleanup exceptions but don't fail the test because of cleanup issues
            pass

test_post_api_requests_create_new_job_request()