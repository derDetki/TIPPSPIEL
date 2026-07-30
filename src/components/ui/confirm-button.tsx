"use client";

type Props = {
  children: React.ReactNode;
  confirmMessage: string;
  className?: string;
  type?: "submit" | "button";
  formAction?: (formData: FormData) => void | Promise<void>;
};

/** Submit button that asks for confirmation before continuing. */
export function ConfirmButton({
  children,
  confirmMessage,
  className,
  type = "submit",
  formAction,
}: Props) {
  return (
    <button
      type={type}
      formAction={formAction}
      className={className}
      onClick={(event) => {
        if (!window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
    >
      {children}
    </button>
  );
}
