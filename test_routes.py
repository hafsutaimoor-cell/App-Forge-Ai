import sys
sys.path.insert(0, 'backend')
from app.main import app
print("=== All Routes ===")
for route in app.routes:
    if hasattr(route, 'path'):
        print(f"  {route.path}")
print()
print("=== Auth Routes Only ===")
for route in app.routes:
    if hasattr(route, 'path') and '/auth/' in str(route.path):
        methods = list(route.methods) if hasattr(route, 'methods') else "N/A"
        print(f"  {route.path} - {methods}")
