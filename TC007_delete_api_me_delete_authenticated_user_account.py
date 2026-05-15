import requests

BASE_URL = "http://localhost:3000"
JWT_TOKEN = "your_jwt_token_here"  # Replace with a valid JWT token for the user
TIMEOUT = 30

def test_put_api_me_role_update_user_role():
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {JWT_TOKEN}"
    }

    # First, get current user info to know the current role
    try:
        resp_get = requests.get(f"{BASE_URL}/api/me", headers=headers, timeout=TIMEOUT)
        resp_get.raise_for_status()
        user_data = resp_get.json()
        original_role = user_data.get("role")
        assert original_role is not None, "Original user role not found"
    except Exception as e:
        assert False, f"Failed to get current user profile: {e}"

    # Determine a new role different from the current one for update testing
    possible_roles = ["worker", "client", "company"]
    new_role = next((r for r in possible_roles if r != original_role), None)
    assert new_role is not None, "No alternative role available for update test"

    # Prepare payload to update the user role
    payload = {"role": new_role}

    # Update user role with PUT /api/me/role
    try:
        resp_put = requests.put(f"{BASE_URL}/api/me/role", json=payload, headers=headers, timeout=TIMEOUT)
        resp_put.raise_for_status()
        updated_data = resp_put.json()
        assert updated_data.get("role") == new_role, "Role in response does not match updated role"
    except Exception as e:
        assert False, f"Failed to update user role: {e}"

    # Verify the change is persisted by fetching user profile again
    try:
        resp_verify = requests.get(f"{BASE_URL}/api/me", headers=headers, timeout=TIMEOUT)
        resp_verify.raise_for_status()
        verify_data = resp_verify.json()
        assert verify_data.get("role") == new_role, "Persisted user role does not match updated role"
    except Exception as e:
        assert False, f"Failed to verify updated user role: {e}"

    # Restore original role to avoid side effects on user data
    try:
        resp_restore = requests.put(f"{BASE_URL}/api/me/role", json={"role": original_role}, headers=headers, timeout=TIMEOUT)
        resp_restore.raise_for_status()
        restore_data = resp_restore.json()
        assert restore_data.get("role") == original_role, "User role restore failed"
    except Exception as e:
        # Log restore failure but do not fail the main test since update succeeded
        print(f"Warning: failed to restore original role: {e}")

test_put_api_me_role_update_user_role()
