/** `next/font/local` only works inside the Next.js compiler; tests get a stable class name. */
export default function localFont() {
  return { className: "font-local-mock", style: { fontFamily: "LocalMock" } };
}
