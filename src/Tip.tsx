import {
  useState,
  useRef,
  useId,
  useEffect,
  useLayoutEffect,
  type ComponentProps,
} from "react";
import { createPortal } from "react-dom";
import { Info } from "lucide-react";

type Props = ComponentProps<"button"> & { tip: string; help?: boolean };
export function Tip({
  tip,
  help,
  onClick,
  children,
  type = "button",
  ...props
}: Props) {
  const [visible, show] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLSpanElement>(null);
  const timer = useRef<number>(undefined);
  const held = useRef(false);
  const id = useId();
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => cancel, []);
  useLayoutEffect(() => {
    const el = anchor.current,
      box = popup.current;
    if (!visible || !el || !box) return;
    const r = el.getBoundingClientRect();
    const left = Math.max(
      8,
      Math.min(
        innerWidth - box.offsetWidth - 8,
        r.left + (r.width - box.offsetWidth) / 2,
      ),
    );
    box.style.left = left + "px";
    box.style.top =
      ((r.bottom + box.offsetHeight + 12 > innerHeight || !help) &&
      r.top >= box.offsetHeight + 12
        ? r.top - box.offsetHeight - 8
        : r.bottom + 8) + "px";
    const hide = () => show(false);
    function outside(e: Event) {
      if (!el?.contains(e.target as Node)) hide();
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        hide();
      }
    }
    document.addEventListener("keydown", escape, true);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      document.removeEventListener("keydown", escape, true);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [visible, tip, help]);
  return (
    <>
      <button
        {...props}
        type={type}
        ref={anchor}
        aria-describedby={visible ? id : undefined}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") {
            cancel();
            timer.current = window.setTimeout(() => show(true), 350);
          }
        }}
        onPointerLeave={(e) => {
          cancel();
          if (e.pointerType === "mouse") show(false);
        }}
        onPointerDown={(e) => {
          held.current = false;
          cancel();
          if (e.pointerType !== "mouse" && !help)
            timer.current = window.setTimeout(() => {
              held.current = true;
              show(true);
            }, 480);
        }}
        onPointerCancel={cancel}
        onPointerUp={cancel}
        onContextMenu={(e) => e.preventDefault()}
        onFocus={(e) => {
          if (
            e.currentTarget.matches(":focus-visible") &&
            document.activeElement === e.currentTarget
          )
            show(true);
        }}
        onBlur={() => {
          cancel();
          show(false);
        }}
        onClick={(e) => {
          cancel();
          if (held.current && e.detail !== 0) {
            e.preventDefault();
            held.current = false;
            return;
          }
          if (help) {
            show(true);
            return;
          }
          show(false);
          onClick?.(e);
        }}
      >
        {children}
      </button>
      {visible &&
        createPortal(
          <span id={id} role="tooltip" ref={popup}>
            {tip}
          </span>,
          anchor.current?.closest("dialog") ?? document.body,
        )}
    </>
  );
}
export function Help({ label, tip }: { label: string; tip: string }) {
  return (
    <Tip className="help" help aria-label={label} tip={tip}>
      <Info />
    </Tip>
  );
}
