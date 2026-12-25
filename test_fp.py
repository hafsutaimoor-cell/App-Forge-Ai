import urllib.request, urllib.error, json

# Test forgot password endpoint
data = json.dumps({"email": "test@example.com"}).encode()
req = urllib.request.Request(
    "http://localhost:8000/api/auth/forgot-password",
    data=data,
    headers={"Content-Type": "application/json"},
    method="POST"
)
try:
    r = urllib.request.urlopen(req, timeout=5)
    print("Forgot password:", r.status, r.read().decode()[:200])
except urllib.error.HTTPError as e:
    print("Forgot password error:", e.code, e.read().decode()[:200])
except Exception as e:
    print("Forgot password ERROR:", type(e).__name__, e)

# Test frontend login page
try:
    r = urllib.request.urlopen(urllib.request.Request("http://localhost:3000/login"), timeout=5)
    print("Frontend login:", r.status, "LIVE!")
except Exception as e:
    print("Frontend ERROR:", type(e).__name__, e)
