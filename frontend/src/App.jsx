import { useEffect, useState } from 'react'
import './App.css'

const API_URL = 'http://localhost:8000'

function App() {
  const [content, setContent] = useState('')
  const [memos, setMemos] = useState([])

  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const [completingId, setCompletingId] = useState(null)
  const [completeError, setCompleteError] = useState('')

  const [editingId, setEditingId] = useState(null)
  const [editContent, setEditContent] = useState('')
  const [isSavingEdit, setIsSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')

  const [deletingId, setDeletingId] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  const [showCompleted, setShowCompleted] = useState(false)

  const quickMemos = memos.filter((memo) => !memo.completed)
  const completedMemos = memos.filter((memo) => memo.completed)
  const visibleMemos = showCompleted ? completedMemos : quickMemos
  const listTitle = showCompleted ? '완료된 할 일' : '퀵 메모'

  // 화면이 열리면 저장된 메모 목록을 가져옵니다.
  useEffect(() => {
    const controller = new AbortController()

    async function loadMemos() {
      try {
        const response = await fetch(`${API_URL}/memos?include_completed=true`, {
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

  // 서버가 완료 처리를 확인한 메모만 화면 목록에서 제외합니다.
  async function handleComplete(memo) {
    if (completingId !== null) return

    setCompletingId(memo.id)
    setCompleteError('')

    try {
      const response = await fetch(`${API_URL}/memos/${memo.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !memo.completed }),
      })

      if (!response.ok) throw new Error('완료 상태 변경 실패')

      const updatedMemo = await response.json()
      setMemos((previousMemos) =>
        previousMemos.map((item) =>
          item.id === updatedMemo.id ? updatedMemo : item
        )
      )
    } catch {
      setCompleteError('완료 상태를 바꾸지 못했어요. 다시 시도해 주세요.')
    } finally {
      setCompletingId(null)
    }
  }

  function startEditing(memo) {
    setEditingId(memo.id)
    setEditContent(memo.content)
    setEditError('')
  }

  async function handleEditSubmit(event) {
    event.preventDefault()

    const trimmedContent = editContent.trim()
    if (trimmedContent === '' || isSavingEdit) return

    setIsSavingEdit(true)
    setEditError('')

    try {
      const response = await fetch(`${API_URL}/memos/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: trimmedContent }),
      })

      if (!response.ok) throw new Error('메모 수정 실패')

      const updatedMemo = await response.json()
      setMemos((previousMemos) =>
        previousMemos.map((memo) => (memo.id === updatedMemo.id ? updatedMemo : memo))
      )
      setEditingId(null)
    } catch {
      setEditError('수정 내용을 저장하지 못했어요. 입력한 내용은 유지돼요.')
    } finally {
      setIsSavingEdit(false)
    }
  }

  async function handleDelete(memoId) {
    if (deletingId !== null || !window.confirm('이 메모를 삭제할까요?')) return

    setDeletingId(memoId)
    setDeleteError('')

    try {
      const response = await fetch(`${API_URL}/memos/${memoId}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('메모 삭제 실패')

      setMemos((previousMemos) =>
        previousMemos.filter((memo) => memo.id !== memoId)
      )
    } catch {
      setDeleteError('메모를 삭제하지 못했어요. 목록에는 그대로 남아 있어요.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="목록 탐색">
        <div className="sidebar-brand">
          <span className="app-icon" aria-hidden="true">
            <svg viewBox="0 0 28 28" fill="none">
              <circle cx="7" cy="7" r="2" fill="currentColor" />
              <circle cx="7" cy="14" r="2" fill="currentColor" />
              <circle cx="7" cy="21" r="2" fill="currentColor" />
              <path d="M13 7h9M13 14h9M13 21h9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </span>
          <span>나의 목록</span>
        </div>

        <p className="sidebar-caption">목록</p>
        <nav>
          <button
            type="button"
            className="list-link"
            aria-current={!showCompleted ? 'page' : undefined}
            onClick={() => setShowCompleted(false)}
          >
            <span className="list-icon" aria-hidden="true">≡</span>
            <span>퀵 메모</span>
            <span className="sidebar-count">{quickMemos.length}</span>
          </button>

          <button
            type="button"
            className="list-link"
            aria-current={showCompleted ? 'page' : undefined}
            onClick={() => setShowCompleted(true)}
          >
            <span className="list-icon" aria-hidden="true">✓</span>
            <span>완료된 할 일</span>
            <span className="sidebar-count">{completedMemos.length}</span>
          </button>
        </nav>

        <p className="sidebar-note">작은 할 일도 잊지 않도록.</p>
      </aside>

      <main className="memo-pane">
        <div className="pane-toolbar">
          나의 목록 <span aria-hidden="true">/</span> {listTitle}
        </div>

        <header className="memo-header">
          <div>
            <h1 id="memo-heading" tabIndex={-1}>{listTitle}</h1>
            <p className="memo-description">생각난 일을 가볍게 적어두세요.</p>
          </div>
          <span
            className="memo-count"
            aria-label={loadError || isLoading ? '메모 수 확인 중' : `메모 ${visibleMemos.length}개`}
          >
            {isLoading || loadError ? '—' : visibleMemos.length}
          </span>
        </header>

        <section className="memo-content" aria-labelledby="memo-heading" aria-busy={isLoading}>
          {loadError && <p className="notice" role="alert">{loadError}</p>}
          {completeError && (
            <p className="notice" role="alert">{completeError}</p>
          )}
          {completeError && (
            <p className="notice" role="alert">{completeError}</p>
          )}
          {deleteError && <p className="notice" role="alert">{deleteError}</p>}

          {isLoading ? (
            <p className="loading-message" role="status">메모를 불러오는 중입니다.</p>
          ) : visibleMemos.length === 0 ? (
            <div className="empty-state">
              <svg className="empty-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <rect x="13" y="7" width="38" height="50" rx="8" stroke="currentColor" strokeWidth="2" />
                <circle cx="24" cy="22" r="3" stroke="currentColor" strokeWidth="2" />
                <circle cx="24" cy="33" r="3" stroke="currentColor" strokeWidth="2" />
                <circle cx="24" cy="44" r="3" stroke="currentColor" strokeWidth="2" />
                <path d="M33 22h9M33 33h9M33 44h9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <h2>{loadError ? '목록을 불러올 수 없어요' : '아직 메모가 없어요'}</h2>
              <p>{loadError ? '연결이 준비되면 페이지를 새로고침해 주세요.' : '다이소 들리기, 지우개 사기… 생각날 때 적어보세요.'}</p>
            </div>
          ) : (
            <ul className="memo-list">
                {visibleMemos.map((memo) => (
                  <li className="memo-row" key={memo.id}>
                  <button
                    type="button"
                    className={memo.completed ? 'memo-marker memo-marker--checked' : 'memo-marker'}
                    onClick={() => handleComplete(memo)}
                    disabled={completingId !== null || editingId !== null || deletingId !== null}
                    aria-label={`${memo.content} ${memo.completed ? '미완료로 되돌리기' : '완료하기'}`}
                    aria-busy={completingId === memo.id}
                    aria-pressed={memo.completed}
                  />
                  {editingId === memo.id ? (
                    <form className="memo-edit-form" onSubmit={handleEditSubmit}>
                      <input
                        aria-label="메모 내용 수정"
                        value={editContent}
                        onChange={(event) => setEditContent(event.target.value)}
                        disabled={isSavingEdit}
                      />
                      <button type="submit"
                        className="memo-action memo-action--edit"
                        disabled={isSavingEdit || editContent.trim() === ''}>
                        {isSavingEdit ? '저장 중…' : '저장'}
                      </button>
                      <button type="button"
                        className="memo-action"
                        onClick={() => setEditingId(null)} disabled={isSavingEdit}>
                        취소
                      </button>
                      {editError && <p role="alert">{editError}</p>}
                    </form>
                  ) : (
                    <>
                      <span className="memo-text">{memo.content}</span>
                      <button
                        type="button"
                        onClick={() => startEditing(memo)}
                        className="memo-action memo-action--edit"
                        disabled={editingId !== null || deletingId !== null || completingId !== null}
                      >
                        수정
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(memo.id)}
                        className="memo-action memo-action--delete"
                        disabled={editingId !== null || deletingId !== null || completingId !== null}
                      >
                        {deletingId === memo.id ? '삭제 중…' : '삭제'}
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className="composer-area">
          <form className="memo-form" onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="memo-content">새로운 메모</label>
            <span className="composer-plus" aria-hidden="true">+</span>
            <input
              id="memo-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="새로운 메모"
              disabled={isSubmitting}
              autoComplete="off"
              aria-describedby={submitError ? 'submit-error' : 'input-hint'}
            />
            <button
              type="submit"
              disabled={isLoading || isSubmitting || content.trim() === ''}
            >
              {isSubmitting ? '저장 중…' : '추가'}
            </button>
          </form>
          {submitError ? (
            <p className="submit-error" id="submit-error" role="alert">{submitError}</p>
          ) : (
            <p className="input-hint" id="input-hint">Enter 키로 빠르게 추가할 수 있어요.</p>
          )}
        </footer>
      </main>
    </div>
  )
}

export default App
