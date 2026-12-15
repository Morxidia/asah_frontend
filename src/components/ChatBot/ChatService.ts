const storageKey = (userId: number) => `sultaf:chat-conversation:${userId}`
const validConversation = /^[a-zA-Z0-9_-]{1,80}$/

export function conversationFor(userId: number): string {
  try {
    const saved = localStorage.getItem(storageKey(userId))
    if (saved && validConversation.test(saved)) return saved
  } catch {
    // Restricted storage can still use the existing per-account API conversation.
  }
  return 'default'
}

export function newConversationFor(userId: number): string {
  const next = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('')
  try {
    localStorage.setItem(storageKey(userId), next)
  } catch {
    // Continue with an isolated conversation for this page session.
  }
  return next
}
