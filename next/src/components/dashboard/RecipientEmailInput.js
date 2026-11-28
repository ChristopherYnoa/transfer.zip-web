"use client"

import { Input } from "@/components/ui/input"
import { getRecentRecipients } from "@/lib/client/Api"
import { useId, useRef, useState } from "react"

export default function RecipientEmailInput({
  value, onValueChange, onSelect = onValueChange, onBlur, onEnter,
  excludedEmails = [], children, ...inputProps
}) {
  const listId = useId()
  const loading = useRef(false)
  const [history, setHistory] = useState(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  const query = value.trim().toLowerCase()
  const excluded = new Set(excludedEmails.map(email => email.toLowerCase()))
  const suggestions = query
    ? (history ?? []).filter(email => {
      const lower = email.toLowerCase()
      return lower.includes(query) && !excluded.has(lower)
    }).slice(0, 6)
    : []
  const expanded = open && suggestions.length > 0
  const activeEmail = expanded ? suggestions[activeIndex] : undefined

  const closeSuggestions = () => {
    setOpen(false)
    setActiveIndex(-1)
  }

  const handleFocus = async () => {
    setOpen(true)
    if (history !== null || loading.current) return
    loading.current = true
    try {
      setHistory(await getRecentRecipients())
    }
    catch {
      // Keep manual entry available when history is unavailable.
    }
    finally {
      loading.current = false
    }
  }

  const selectEmail = email => {
    closeSuggestions()
    onSelect(email)
  }

  const handleKeyDown = event => {
    if (event.nativeEvent.isComposing) return
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && suggestions.length) {
      event.preventDefault()
      setOpen(true)
      setActiveIndex(index => {
        if (event.key === "ArrowDown") return (index + 1) % suggestions.length
        return index <= 0 ? suggestions.length - 1 : index - 1
      })
    }
    else if (event.key === "Escape" && expanded) {
      event.preventDefault()
      event.stopPropagation()
      closeSuggestions()
    }
    else if (event.key === "Enter") {
      if (activeEmail) {
        event.preventDefault()
        selectEmail(activeEmail)
      }
      else if (onEnter) {
        event.preventDefault()
        onEnter(value)
      }
    }
  }

  return (
    <div className="relative">
      <div className="relative flex items-center">
        <Input
          {...inputProps}
          type="email"
          value={value}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={activeEmail ? `${listId}-${activeIndex}` : undefined}
          onFocus={handleFocus}
          onChange={event => {
            setOpen(true)
            setActiveIndex(-1)
            onValueChange(event.target.value)
          }}
          onBlur={() => {
            closeSuggestions()
            onBlur?.(value)
          }}
          onKeyDown={handleKeyDown}
        />
        {children}
      </div>
      {expanded && (
        <ul id={listId} role="listbox" aria-label="Previous recipients" className="absolute inset-x-0 top-full z-20 mt-1 rounded-md border bg-white p-1 shadow-md">
          {suggestions.map((email, index) => (
            <li
              key={email}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              className="cursor-pointer break-all rounded px-2 py-1.5 text-sm hover:bg-primary-100 aria-selected:bg-primary-100"
              onMouseDown={event => event.preventDefault()}
              onClick={() => selectEmail(email)}
            >
              {email}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
