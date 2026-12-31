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

## API

| 요청 | 동작 | 성공 응답 |
| --- | --- | --- |
| `GET /memos` | 미완료 메모를 추가한 순서대로 조회 | `200`, 메모 배열 |
| `GET /memos?include_completed=true` | 완료·미완료 메모를 모두 조회 | `200`, 메모 배열 |
| `POST /memos` | `{"content": "메모 내용"}`으로 등록 | `201`, 생성한 메모 |
| `PATCH /memos/{id}` | 내용 또는 완료 상태 수정 | `200`, 수정한 메모 |
| `DELETE /memos/{id}` | 해당 메모를 DB에서 삭제 | `204`, 본문 없음 |

메모 응답에는 `id`, `content`, `completed`가 포함됩니다. 삭제에는 요청 본문이 필요 없습니다.

PATCH는 `{"content": "수정한 내용"}`, `{"completed": true}`, `{"completed": false}`를 지원합니다. 두 필드를 함께 보낼 수도 있습니다. 생략한 필드는 기존 값을 유지합니다.

내용의 앞뒤 공백은 제거합니다. 공백뿐인 내용, 수정할 필드가 없는 PATCH, 명시적인 `null`, boolean이 아닌 완료 상태는 `422`로 거절합니다. 완료 상태는 JSON의 `true`·`false`를 사용하세요. 문자열 `"true"`나 숫자 `1`은 허용하지 않습니다.

존재하지 않는 ID의 수정·삭제는 `404`를 반환합니다. 이미 삭제한 ID를 다시 삭제해도 `404`입니다. 삭제는 완료 처리와 달리 DB 행을 제거합니다.

## 수동 검증

기존 메모 대신 테스트용 메모를 새로 등록하고 그 ID로 확인하세요.

1. POST로 메모를 등록하고 ID를 확인합니다.
2. PATCH로 내용만 수정하고 완료 상태가 유지되는지 확인합니다.
3. 완료 상태를 `true`로 바꾸고 기본 GET 목록에서 제외되는지 확인합니다.
4. `include_completed=true`로 조회하면 완료한 메모도 반환되는지 확인합니다.
5. 완료 상태를 `false`로 바꿔 기본 목록에 다시 나타나는지 확인합니다.
6. DELETE로 삭제한 뒤 전체 조회에서도 해당 ID가 없는지 확인합니다. 같은 ID를 다시 삭제하면 `404`입니다.
7. 서버를 재시작하고 수정·완료·삭제 결과가 DB에 유지되는지 확인합니다.
8. PATCH에 빈 객체, 공백 내용, 잘못된 boolean을 보내 `422`와 데이터 미변경을 확인합니다.

CORS는 `http://localhost:5173`에서 보내는 GET·POST·PATCH·DELETE를 허용합니다. 실제 프론트 연동 시 브라우저의 PATCH·DELETE 사전 요청도 확인하세요.
