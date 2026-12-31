import sqlite3
from contextlib import asynccontextmanager, closing
from pathlib import Path

from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, StrictBool

DB_PATH = Path(__file__).resolve().with_name("memos.db")


class MemoCreate(BaseModel):
    content: str


class MemoUpdate(BaseModel):
    content: str | None = None
    completed: StrictBool | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    with closing(sqlite3.connect(DB_PATH)) as conn, conn:
        # Serialize schema changes when multiple server processes start together.
        conn.execute("BEGIN IMMEDIATE")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS memos (
                id INTEGER PRIMARY KEY,
                content TEXT NOT NULL,
                completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1))
            )
        """)
        columns = {column[1] for column in conn.execute("PRAGMA table_info(memos)")}
        if "completed" not in columns:
            conn.execute("""
                ALTER TABLE memos
                ADD COLUMN completed INTEGER NOT NULL DEFAULT 0
                CHECK (completed IN (0, 1))
            """)
    yield


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Content-Type"],
)
# 이 설정은 http://localhost:5173에서 열린 화면이 메모 목록을 조회하거나
# JSON으로 새 메모를 보낼 수 있게 해요. 팀원이 나중에 Mac에서 실행할 때도 React 주소를 http://localhost:5173으로 열면 같은 설정을 써요.


@app.get("/memos")
def get_memos(include_completed: bool = False):
    query = "SELECT id, content, completed FROM memos"

    if not include_completed:
        query += " WHERE completed = 0"

    query += " ORDER BY id"

    with closing(sqlite3.connect(DB_PATH)) as conn:
        rows = conn.execute(query).fetchall()

    return [
        {
            "id": memo_id,
            "content": content,
            "completed": bool(completed),
        }
        for memo_id, content, completed in rows
    ]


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

    return {"id": memo_id, "content": content, "completed": False}


@app.patch("/memos/{id}")
def update_memo(id: int, memo: MemoUpdate):
    # 요청에서 실제로 전달한 항목만 수정합니다.
    changes = memo.model_dump(exclude_unset=True)

    if not changes:
        raise HTTPException(
            status_code=422,
            detail="수정할 항목을 입력해 주세요.",
        )

    if any(value is None for value in changes.values()):
        raise HTTPException(
            status_code=422,
            detail="수정할 값에 null을 사용할 수 없습니다.",
        )

    if "content" in changes:
        changes["content"] = changes["content"].strip()

        if not changes["content"]:
            raise HTTPException(
                status_code=422,
                detail="메모 내용을 입력해 주세요.",
            )

    with closing(sqlite3.connect(DB_PATH)) as conn, conn:
        # 기존 값을 읽고 수정하는 동안 다른 쓰기가 끼어들지 않게 합니다.
        conn.execute("BEGIN IMMEDIATE")

        row = conn.execute(
            "SELECT content, completed FROM memos WHERE id = ?",
            (id,),
        ).fetchone()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="메모를 찾을 수 없습니다.",
            )

        old_content, old_completed = row
        content = changes.get("content", old_content)
        completed = changes.get("completed", bool(old_completed))

        conn.execute(
            "UPDATE memos SET content = ?, completed = ? WHERE id = ?",
            (content, int(completed), id),
        )

    return {
        "id": id,
        "content": content,
        "completed": completed,
    }


@app.delete("/memos/{id}", status_code=204, response_class=Response)
def delete_memo(id: int):
    with closing(sqlite3.connect(DB_PATH)) as conn, conn:
        cursor = conn.execute(
            "DELETE FROM memos WHERE id = ?",
            (id,),
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="메모를 찾을 수 없습니다.",
            )

    # 204 응답에는 JSON을 포함한 본문을 넣지 않습니다.
    return Response(status_code=204)
