import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { hashFor, readRoute, type Route } from "./collection"

type Position = { y: number; focus?: string }
type Options = { replace?: boolean; keepScroll?: boolean }
export type Navigate = (route: Route, options?: Options) => void

export function useNavigation() {
  const [route, setRoute] = useState(() => readRoute(location.hash))
  const restore = useRef<Position | null>(null)

  useEffect(() => {
    const previous = history.scrollRestoration
    history.scrollRestoration = "manual"
    function pop() {
      restore.current = history.state?.position ?? { y: 0 }
      setRoute(readRoute(location.hash))
    }
    window.addEventListener("popstate", pop)
    return () => {
      window.removeEventListener("popstate", pop)
      history.scrollRestoration = previous
    }
  }, [])

  useLayoutEffect(() => {
    const position = restore.current
    if (!position) return
    restore.current = null
    window.scrollTo(0, position.y)
    if (position.focus) document.getElementById(position.focus)?.focus({ preventScroll: true })
  }, [route])

  const navigate: Navigate = (next, options = {}) => {
    const to = hashFor(next)
    if (options.replace) {
      history.replaceState(history.state, "", to)
    } else {
      const position = { y: window.scrollY, focus: document.activeElement?.id }
      history.replaceState({ ...history.state, position }, "")
      history.pushState({ fromMuseum: route.view }, "", to)
    }
    if (!options.keepScroll) restore.current = { y: 0 }
    setRoute(next)
  }

  function openWork(work: string) {
    if (route.view === "timeline") {
      navigate({ view: "works", work, sort: "oldest" })
      return
    }
    const view = route.view === "explore" ? "works" : route.view
    navigate({ ...route, view, work }, { replace: !!route.work, keepScroll: view === route.view })
  }

  function closeWork() {
    if (history.state?.fromMuseum) history.back()
    else navigate({ ...route, work: undefined }, { replace: true, keepScroll: true })
  }

  function leaveTour() {
    if (history.state?.fromMuseum === "explore") history.back()
    else navigate({ view: "explore" }, { replace: true })
  }

  return { route, navigate, openWork, closeWork, leaveTour, from: history.state?.fromMuseum }
}
