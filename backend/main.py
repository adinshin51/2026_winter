import sqlite3
from contextlib import asynccontextmanager, closing
from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

DB_PATH = Path(__file__).resolve().with_name("memos.db")


@asynccontextmanager
async def lifespan(app: FastAPI):
    with closing(sqlite3.connect(DB_PATH)) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS memos (
                id INTEGER PRIMARY KEY,
                content TEXT NOT NULL
            )
        """)
        conn.commit()
    yield


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
# 이 설정은 http://localhost:5173에서 열린 화면이 메모 목록을 조회하거나
# JSON으로 새 메모를 보낼 수 있게 해요. 팀원이 나중에 Mac에서 실행할 때도 React 주소를 http://localhost:5173으로 열면 같은 설정을 써요.

@app.get("/memos")
def get_memos():
    with closing(sqlite3.connect(DB_PATH)) as conn:
        rows = conn.execute(
            "SELECT id, content FROM memos ORDER BY id"
        ).fetchall()

    return [{"id": memo_id, "content": content} for memo_id, content in rows]

class MemoCreate(BaseModel):
    content: str


@app.post("/memos", status_code=201)
def create_memo(memo: MemoCreate):
    content = memo.content.strip()

    if not content:
        raise HTTPException(status_code=422, detail="메모 내용을 입력해 주세요.")

    with closing(sqlite3.connect(DB_PATH)) as conn:
        cursor = conn.execute(
            "INSERT INTO memos (content) VALUES (?)",
            (content,),
        )
        memo_id = cursor.lastrowid
        conn.commit()

    return {"id": memo_id, "content": content}