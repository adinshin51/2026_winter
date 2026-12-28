import { useState } from 'react'

function App() {
  const [content, setContent] = useState('')
  const [memos, setMemos] = useState([])

  function handleSubmit(event) {
    event.preventDefault()

    const trimmedContent = content.trim()

    if (trimmedContent === '') {
      return
    }

    const newMemo = {
      id: crypto.randomUUID(),
      content: trimmedContent,
    }

    setMemos([...memos, newMemo])
    setContent('')
  }

  return (
    <main>
      <h1>퀵 메모</h1>

      <form onSubmit={handleSubmit}>
        <label htmlFor="memo-content">기억할 일</label>

        <input
          id="memo-content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="예: 지우개 사기"
        />

        <button type="submit">추가</button>
      </form>

      {memos.length === 0 ? (
        <p>아직 메모가 없습니다.</p>
      ) : (
        <ul>
          {memos.map((memo) => (
            <li key={memo.id}>{memo.content}</li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default App