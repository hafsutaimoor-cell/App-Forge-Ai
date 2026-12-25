import sys

content = open('backend/app/api/builds.py', 'r').read()

old = '@router.post("")\nasync def create_build(\n    project_id: int,\n    background_tasks: BackgroundTasks,\n    build_type: str = "apk",\n    current_user: models.User = Depends(get_current_user),\n    db: Session = Depends(get_db),\n):'

new = '''from pydantic import BaseModel

class BuildCreateRequest(BaseModel):
    project_id: int
    build_type: str = "apk"


@router.post("")
async def create_build(
    request: BuildCreateRequest,
    background_tasks: BackgroundTasks,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project_id = request.project_id
    build_type = request.build_type'''

content = content.replace(old, new, 1)

open('backend/app/api/builds.py', 'w').write(content)
print('Done!')