import { useEffect, useState } from 'react'

const API_URL = 'http://localhost:8000'

function App() {
  const [content, setContent] = useState('')
  const [memos, setMemos] = useState([])

  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  // 화면이 열리면 저장된 메모 목록을 가져옵니다.
  useEffect(() => {
    const controller = new AbortController()

    async function loadMemos() {
      try {
        const response = await fetch(`${API_URL}/memos`, {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error('메모 조회 실패')
        }

        const data = await response.json()
        setMemos(data)
      } catch (error) {
        if (error.name !== 'AbortError') {
          setLoadError(
            '메모를 불러오지 못했습니다. 서버 연결을 확인해 주세요.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadMemos()

    return () => controller.abort()
  }, [])

  // 버튼이나 Enter로 폼을 제출하면 실행합니다.
  async function handleSubmit(event) {
    event.preventDefault()

    const trimmedContent = content.trim()

    if (trimmedContent === '' || isSubmitting) {
      return
    }

    setIsSubmitting(true)
    setSubmitError('')

    try {
      const response = await fetch(`${API_URL}/memos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: trimmedContent,
        }),
      })

      if (!response.ok) {
        throw new Error('메모 저장 실패')
      }

      const savedMemo = await response.json()

      setMemos((previousMemos) => [...previousMemos, savedMemo])
      setContent('')
    } catch {
      setSubmitError(
        '저장에 실패했습니다. 입력 내용은 유지됩니다. 서버 연결을 확인해 주세요.'
      )
    } finally {
      setIsSubmitting(false)
    }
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
          disabled={isSubmitting}
        />

        <button
          type="submit"
          disabled={isLoading || isSubmitting || content.trim() === ''}
        >
          {isSubmitting ? '저장 중…' : '추가'}
        </button>
      </form>

      {submitError && <p role="alert">{submitError}</p>}

      {isLoading ? (
        <p>메모를 불러오는 중입니다.</p>
      ) : (
        <>
          {loadError && <p role="alert">{loadError}</p>}

          {memos.length === 0 ? (
            <p>
              {loadError
                ? '서버에 저장된 목록은 아직 확인할 수 없습니다.'
                : '아직 메모가 없습니다.'}
            </p>
          ) : (
            <ul>
              {memos.map((memo) => (
                <li key={memo.id}>{memo.content}</li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  )
}

export default App