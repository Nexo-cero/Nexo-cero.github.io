import requests
from requests.auth import HTTPBasicAuth

def test_tc008_get_public_workers_directory():
    base_url = "http://localhost:3000"
    endpoint = "/api/workers"
    url = base_url + endpoint

    try:
        response = requests.get(url, timeout=30)
        assert response.status_code == 200, f"Expected status code 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list of workers"
    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_tc008_get_public_workers_directory()