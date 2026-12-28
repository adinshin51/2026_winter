# 퀵 메모 백엔드

저장소 루트에서 아래 명령을 실행합니다. Python 3가 필요합니다.

```bash
cd backend
python3 -m venv .venv
./.venv/bin/python -m pip install -r requirements.txt
./.venv/bin/python -m uvicorn main:app --reload --port 8000
```

API 테스트 화면은 http://localhost:8000/docs 입니다.
React는 같은 컴퓨터에서 http://localhost:5173 으로 실행합니다.
SQLite 파일 `memos.db`는 백엔드를 처음 실행할 때 자동으로 생성됩니다.