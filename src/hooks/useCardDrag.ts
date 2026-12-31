import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

/** How long a finger rests on a card before it is picked up. */
const HOLD_MS = 250;
/** A finger that moves this far before then is scrolling or swiping. */
const HOLD_TOLERANCE = 10;
/** A mouse picks the card up once it moves this far. */
const MOUSE_DISTANCE = 6;
/** Holding a card this close to the screen's edge scrolls the page. */
const EDGE = 90;
const EDGE_SPEED = 9;

export interface CardDrag {
  id: string;
  x: number;
  y: number;
  /** The card under the pointer, when it is not the dragged one. */
  overId: string | null;
}

function findCard(x: number, y: number, draggedId: string): string | null {
  const id = document
    .elementFromPoint(x, y)
    ?.closest<HTMLElement>("[data-drop-id]")?.dataset.dropId;
  return id && id !== draggedId ? id : null;
}

/**
 * Drag one card onto another, with a mouse or by holding a finger on it.
 * Native drag and drop is not used because phones do not support it well.
 * Drop targets carry a data-drop-id attribute.
 */
export function useCardDrag(onDrop: (fromId: string, toId: string) => void) {
  const [drag, setDrag] = useState<CardDrag | null>(null);
  const dragging = useRef(false);
  const cancel = useRef<(() => void) | null>(null);

  useEffect(() => {
    // iOS only honours preventDefault from a listener that was already there
    // when the touch began.
    function holdPage(event: TouchEvent) {
      if (dragging.current && event.cancelable) event.preventDefault();
    }
    window.addEventListener("touchmove", holdPage, { passive: false });
    return () => {
      window.removeEventListener("touchmove", holdPage);
      cancel.current?.();
    };
  }, []);

  const startDrag = useCallback(
    (event: ReactPointerEvent, id: string) => {
      if (!event.isPrimary || event.button !== 0) return;
      cancel.current?.();

      const { pointerId, clientX: startX, clientY: startY } = event;
      const isMouse = event.pointerType === "mouse";
      let x = startX;
      let y = startY;
      let frame = 0;
      const holdTimer = isMouse ? undefined : setTimeout(pickUp, HOLD_MS);

      function show() {
        setDrag({ id, x, y, overId: findCard(x, y, id) });
      }

      function scrollAtEdge() {
        const step =
          y < EDGE
            ? -EDGE_SPEED
            : y > window.innerHeight - EDGE
              ? EDGE_SPEED
              : 0;
        if (step) {
          const before = window.scrollY;
          window.scrollBy(0, step);
          if (window.scrollY !== before) show();
        }
        frame = requestAnimationFrame(scrollAtEdge);
      }

      function pickUp() {
        dragging.current = true;
        navigator.vibrate?.(15);
        show();
        frame = requestAnimationFrame(scrollAtEdge);
      }

      function stop() {
        clearTimeout(holdTimer);
        cancelAnimationFrame(frame);
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
        window.removeEventListener("pointercancel", handleCancel);
        window.removeEventListener("keydown", handleKey);
        window.removeEventListener("contextmenu", handleContextMenu);
        cancel.current = null;
        if (dragging.current) {
          dragging.current = false;
          setDrag(null);
        }
      }

      function handleMove(e: PointerEvent) {
        if (e.pointerId !== pointerId) return;
        x = e.clientX;
        y = e.clientY;
        if (dragging.current) {
          show();
          return;
        }
        const distance = Math.hypot(x - startX, y - startY);
        if (isMouse) {
          if (distance > MOUSE_DISTANCE) pickUp();
        } else if (distance > HOLD_TOLERANCE) {
          stop();
        }
      }

      function handleUp(e: PointerEvent) {
        if (e.pointerId !== pointerId) return;
        const wasDragging = dragging.current;
        stop();
        if (!wasDragging) return;

        // Letting go also fires a click, which would open a card.
        const swallow = (click: MouseEvent) => {
          click.preventDefault();
          click.stopPropagation();
        };
        window.addEventListener("click", swallow, { capture: true });
        setTimeout(
          () => window.removeEventListener("click", swallow, { capture: true }),
          250,
        );

        const toId = findCard(e.clientX, e.clientY, id);
        if (toId) onDrop(id, toId);
      }

      function handleCancel(e: PointerEvent) {
        if (e.pointerId === pointerId) stop();
      }

      function handleKey(e: KeyboardEvent) {
        if (e.key === "Escape") stop();
      }

      // Android opens a menu on a long press.
      function handleContextMenu(e: Event) {
        if (!isMouse) e.preventDefault();
      }

      cancel.current = stop;
      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp);
      window.addEventListener("pointercancel", handleCancel);
      window.addEventListener("keydown", handleKey);
      window.addEventListener("contextmenu", handleContextMenu);
    },
    [onDrop],
  );

  return { drag, startDrag };
}
