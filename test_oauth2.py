import os
os.environ["GOOGLE_CLIENT_ID"] = ""
os.environ["GITHUB_CLIENT_ID"] = ""

import sys
sys.path.insert(0, 'backend')

from app.api.auth import google_auth_url, github_auth_url
import asyncio

async def test():
    result = await google_auth_url()
    print(f"google_auth_url result: {result}")
    
    result2 = await github_auth_url()
    print(f"github_auth_url result: {result2}")

asyncio.run(test())
