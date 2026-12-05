import type { AlertProps } from "@/types/AlertProps";

/** Supports \n for line breaks when passed as a JavaScript string. */
function Alert({ variant, message }: AlertProps) {
  return (
    <div
      className={
        variant === "error"
          ? "rounded-[5px] border border-[#B11B1B] bg-[#F2CDCD] p-3 text-center whitespace-pre-line text-[#B11B1B]"
          : "rounded-[5px] border border-[#116931] bg-[#C4DACC] p-3 text-center whitespace-pre-line text-[#116931]"
      }
      role={variant === "error" ? "alert" : "status"}
    >
      <p>{message}</p>
    </div>
  );
}

export default Alert;
