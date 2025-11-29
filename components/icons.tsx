/**
 * Reusable SVG icon components
 * Keeps markup clean and consistent
 */

export function XIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

export function ScrollIcon() {
  return (
    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
      <path d="M8 10a1.5 1.5 0 113 0 1.5 1.5 0 01-3 0zM14 10a1.5 1.5 0 113 0 1.5 1.5 0 01-3 0z" />
      <path
        fillRule="evenodd"
        d="M2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10S2 17.523 2 12zm6-3a4 4 0 118 0 4 4 0 01-8 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export function LoadingDots() {
  return (
    <>
      <span className="inline-block w-2 h-2 bg-gray-500 rounded-full animate-bounce mr-1"></span>
      <span
        className="inline-block w-2 h-2 bg-gray-500 rounded-full animate-bounce mr-1"
        style={{ animationDelay: "0.2s" }}
      ></span>
      <span
        className="inline-block w-2 h-2 bg-gray-500 rounded-full animate-bounce"
        style={{ animationDelay: "0.4s" }}
      ></span>
    </>
  );
}
