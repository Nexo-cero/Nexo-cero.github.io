import requests

def test_get_public_workers_directory():
    base_url = "http://localhost:3000"
    url = f"{base_url}/api/workers"
    headers = {
        "Accept": "application/json"
    }
    try:
        response = requests.get(url, headers=headers, timeout=30)
        # Status code 200 OK expected
        assert response.status_code == 200, f"Expected status 200 but got {response.status_code}"
        # Response should be a JSON array/list
        workers = response.json()
        assert isinstance(workers, list), f"Expected response to be a list but got {type(workers)}"
    except requests.RequestException as e:
        assert False, f"Request to {url} failed with exception {e}"

test_get_public_workers_directory()