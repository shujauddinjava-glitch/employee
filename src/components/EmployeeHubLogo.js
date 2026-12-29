"use client";

export default function EmployeeHubLogo() {
  return (
    <div
      className="relative flex items-center justify-center gap-3 h-[60px] w-full max-w-[360px] px-8 text-[24px] font-bold tracking-wide whitespace-nowrap select-none shadow-md"
      style={{
        backgroundColor: "#178c92",
        color: "#f3ebeb",
        border: "2px solid #197277",
        borderRadius: "10px 90px 10px 90px",
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 448 512"
        fill="currentColor"
        className="w-6 h-6 shrink-0"
        aria-hidden="true"
      >
        <path d="M224 256A128 128 0 1 0 224 0a128 128 0 1 0 0 256zm-96 55.2C54 332.9 0 401.3 0 482.3C0 498.7 13.3 512 29.7 512H418.3c16.4 0 29.7-13.3 29.7-29.7c0-81-54-149.4-128-171.1V362c0 8.8-7.2 16-16 16s-16-7.2-16-16V304.9c-6-.6-12.1-.9-18.3-.9H256l-16 48 16 112-32 32-32-32 16-112-16-48H178.3c-6.2 0-12.3 .3-18.3 .9V362c0 8.8-7.2 16-16 16s-16-7.2-16-16V311.2z" />
      </svg>
      <span>EMPLOYEE HUB</span>
    </div>
  );
}
