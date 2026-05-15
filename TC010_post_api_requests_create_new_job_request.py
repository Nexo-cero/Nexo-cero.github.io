import requests

BASE_URL = "http://localhost:3000"


def test_get_api_stats_public_platform_statistics():
    url = f"{BASE_URL}/api/stats"
    headers = {
        "Accept": "application/json"
    }
    try:
        response = requests.get(url, headers=headers, timeout=30)
        response.raise_for_status()
        data = response.json()
        # Basic assertions to validate response structure and data types
        assert isinstance(data, dict), "Response should be a JSON object"
        assert "totalWorkers" in data or "totalRequests" in data or "totalCompanies" in data or "totalJobs" in data or len(data) > 0, "Response should contain some statistics"
        # Example checks for typical fields, adjust based on actual returned fields if known
        for key, value in data.items():
            assert value is not None, f"Statistic field '{key}' should not be None"
            if isinstance(value, int) or isinstance(value, float):
                assert value >= 0, f"Statistic field '{key}' should be non-negative"
    except requests.exceptions.RequestException as e:
        assert False, f"Request to {url} failed: {e}"


test_get_api_stats_public_platform_statistics()