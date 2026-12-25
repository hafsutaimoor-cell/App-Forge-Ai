import os
os.environ["GOOGLE_CLIENT_ID"] = ""
os.environ["GITHUB_CLIENT_ID"] = ""

import sys
sys.path.insert(0, 'backend')
from app.api.auth import router
print("Auth router loaded successfully")
for route in router.routes:
    if hasattr(route, "path") and "google" in str(route.path).lower():
        print(f"  Route: {route.path} - {list(route.methods)}")
    if hasattr(route, "path") and "github" in str(route.path).lower():
        print(f"  Route: {route.path} - {list(route.methods)}")
print("Done")
