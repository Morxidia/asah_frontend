import { useId } from 'react'
import type { FormEvent, KeyboardEvent, Ref } from 'react'
import './ChatComposer.css'

type Props = {
  value: string
  blocked: boolean
  inputRef: Ref<HTMLTextAreaElement>
  onChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export default function ChatComposer({ value, blocked, inputRef, onChange, onSubmit }: Props) {
  const inputId = useId()
  const canSend = !!value.trim() && !blocked

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey) return
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
    event.preventDefault()
    if (canSend) event.currentTarget.form?.requestSubmit()
  }

  return (
    <form className="cb-form" onSubmit={onSubmit}>
      <label className="cb-label" htmlFor={inputId}>Tulis pesan</label>
      <div className="cb-input-wrap" data-text={value}>
        <textarea
          id={inputId}
          ref={inputRef}
          className="cb-input"
          value={value}
          rows={1}
          maxLength={1000}
          onChange={event => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Tulis pesan…"
        />
      </div>
      <button type="submit" className="cb-kirim" disabled={!canSend} aria-label="Kirim">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 2L11 13" />
          <path d="M22 2l-7 20-4-9-9-4z" />
        </svg>
      </button>
    </form>
  )
}
