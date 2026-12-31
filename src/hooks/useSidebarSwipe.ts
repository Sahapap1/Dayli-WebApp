import { useEffect, type RefObject } from "react";

const DESKTOP_QUERY = "(min-width: 64rem)";
/** Movement in px before deciding between a swipe and a vertical scroll. */
const LOCK_DISTANCE = 10;
/** Fraction of the screen to drag before letting go switches the state. */
const SWITCH_FRACTION = 0.3;
/** Speed in px/ms at which a short flick switches the state. */
const FLICK_SPEED = 0.4;
/** Same distance as the menu button's open position in Sidebar. */
const BUTTON_TRAVEL = "(100vw - 4.375rem)";

// Areas that scroll sideways themselves opt out with data-swipe-ignore.
const IGNORED_TARGETS =
  "input, textarea, select, dialog, [role='dialog'], [data-swipe-ignore]";

interface Swipe {
  startX: number;
  startY: number;
  dragging: boolean;
  lastX: number;
  lastTime: number;
  speed: number;
}

/**
 * Lets the mobile sidebar follow the finger: swipe right to open, left to
 * close. Positions are written straight to the elements so that dragging does
 * not re-render; letting go hands them back to the CSS transition.
 */
export function useSidebarSwipe(
  sidebar: RefObject<HTMLElement | null>,
  button: RefObject<HTMLElement | null>,
  open: boolean,
  setOpen: (open: boolean) => void,
) {
  useEffect(() => {
    let swipe: Swipe | null = null;

    function place(progress: number) {
      if (sidebar.current) {
        sidebar.current.style.transition = "none";
        sidebar.current.style.translate = `${(progress - 1) * 100}%`;
      }
      if (button.current) {
        button.current.style.transition = "none";
        button.current.style.translate = `calc(${BUTTON_TRAVEL} * ${progress})`;
      }
    }

    function release() {
      for (const element of [sidebar.current, button.current]) {
        element?.style.removeProperty("transition");
        element?.style.removeProperty("translate");
      }
      swipe = null;
    }

    function handleStart(event: TouchEvent) {
      if (event.touches.length > 1) {
        release();
        return;
      }
      const target = event.target;
      if (
        window.matchMedia(DESKTOP_QUERY).matches ||
        (target instanceof Element && target.closest(IGNORED_TARGETS))
      ) {
        return;
      }
      const touch = event.touches[0];
      swipe = {
        startX: touch.clientX,
        startY: touch.clientY,
        dragging: false,
        lastX: touch.clientX,
        lastTime: event.timeStamp,
        speed: 0,
      };
    }

    function handleMove(event: TouchEvent) {
      if (!swipe) return;
      const touch = event.touches[0];
      const dx = touch.clientX - swipe.startX;
      const dy = touch.clientY - swipe.startY;

      if (!swipe.dragging) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < LOCK_DISTANCE) return;
        const towardsOther = open ? dx < 0 : dx > 0;
        if (!towardsOther || Math.abs(dx) <= Math.abs(dy) || !event.cancelable) {
          swipe = null;
          return;
        }
        swipe.dragging = true;
      }

      event.preventDefault();
      const elapsed = event.timeStamp - swipe.lastTime;
      if (elapsed > 0) {
        swipe.speed = (touch.clientX - swipe.lastX) / elapsed;
      }
      swipe.lastX = touch.clientX;
      swipe.lastTime = event.timeStamp;

      const progress = (open ? 1 : 0) + dx / window.innerWidth;
      place(Math.min(Math.max(progress, 0), 1));
    }

    function handleEnd(event: TouchEvent) {
      if (!swipe) return;
      if (swipe.dragging) {
        const direction = open ? -1 : 1;
        const moved =
          ((swipe.lastX - swipe.startX) * direction) / window.innerWidth;
        // A finger that rested before lifting is not a flick.
        const rested = event.timeStamp - swipe.lastTime > 100;
        const speed = rested ? 0 : swipe.speed * direction;
        const switched =
          speed > FLICK_SPEED ||
          (moved > SWITCH_FRACTION && speed > -FLICK_SPEED);
        if (switched) setOpen(!open);
      }
      release();
    }

    document.addEventListener("touchstart", handleStart, { passive: true });
    document.addEventListener("touchmove", handleMove, { passive: false });
    document.addEventListener("touchend", handleEnd);
    document.addEventListener("touchcancel", release);
    return () => {
      document.removeEventListener("touchstart", handleStart);
      document.removeEventListener("touchmove", handleMove);
      document.removeEventListener("touchend", handleEnd);
      document.removeEventListener("touchcancel", release);
      release();
    };
  }, [sidebar, button, open, setOpen]);
}
