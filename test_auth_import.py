import os
import sys
sys.path.insert(0, 'backend')

# Check what file is being loaded
import app.api.auth
print(f"auth.py file: {app.api.auth.__file__}")
print(f"GOOGLE_CLIENT_ID module level: {repr(app.api.auth.GOOGLE_CLIENT_ID)}")
print(f"GITHUB_CLIENT_ID module level: {repr(app.api.auth.GITHUB_CLIENT_ID)}")

from app.main import app
print(f"\nApp routes:")
for route in app.routes:
    if hasattr(route, 'path') and '/auth/google/url' in str(route.path):
        print(f"  Route: {route.path} - {list(route.methods)}")
    if hasattr(route, 'path') and '/auth/github/url' in str(route.path):
        print(f"  Route: {route.path} - {list(route.methods)}")
